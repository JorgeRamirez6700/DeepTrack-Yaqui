package com.deeptrack.service;

import com.deeptrack.dto.LecturaPuntoDTO;
import com.deeptrack.config.ModoOperacion;
import com.deeptrack.dto.SondaDTO;
import com.deeptrack.dto.SondaRequest;
import com.deeptrack.exception.ApiException;
import com.deeptrack.model.Lectura;
import com.deeptrack.model.Sonda;
import com.deeptrack.repository.LecturaRepository;
import com.deeptrack.repository.SondaRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class SondaService {

    static final int MAX_HISTORICO = 20_000;
    private static final PageRequest LIMITE_HISTORICO = PageRequest.of(0, MAX_HISTORICO + 1);

    private final SondaRepository sondaRepository;
    private final LecturaRepository lecturaRepository;
    private final ReglasAlerta reglas;
    private final long vigenciaHoras;
    private final AuditoriaService auditoria;
    private final ModoOperacion modo;

    public SondaService(SondaRepository sondaRepository,
                        LecturaRepository lecturaRepository,
                        ReglasAlerta reglas,
                        @Value("${deeptrack.monitoreo.vigencia-horas:0}") long vigenciaHoras, AuditoriaService auditoria, ModoOperacion modo) {
        this.sondaRepository = sondaRepository;
        this.lecturaRepository = lecturaRepository;
        this.reglas = reglas;
        this.vigenciaHoras = vigenciaHoras;
        this.auditoria = auditoria;
        this.modo = modo;
    }

    /** RF-02 / RF-03: todas las sondas con su última lectura. */
    @Transactional(readOnly = true)
    public List<SondaDTO> listar() {
        List<Sonda> sondas = sondaRepository.findAll();
        if (sondas.isEmpty()) return List.of();
        Map<String, Lectura> ultimas = LotesSondas.consultar(
                sondas.stream().map(Sonda::getIdSonda).toList(), lecturaRepository::findUltimasPorSonda).stream()
                .collect(Collectors.toMap(Lectura::getIdSonda, lectura -> lectura));
        LocalDateTime ahora = LocalDateTime.now();
        return sondas.stream()
                .map(sonda -> toDto(sonda, ultimas.get(sonda.getIdSonda()), ahora))
                .toList();
    }

    @Transactional(readOnly = true)
    public SondaDTO obtener(String idSonda) {
        return toDto(buscar(idSonda));
    }

    /** HU-10: alta de sonda. */
    @Transactional
    public SondaDTO crear(SondaRequest req) {
        modo.exigirEscritura();
        validarLectura(req.profundidadActual());
        validarUbicacion(req);
        String idNormalizado = req.idSonda().trim();
        if (sondaRepository.existsById(idNormalizado)) {
            throw ApiException.conflict("Ya existe una sonda con el ID " + idNormalizado);
        }
        Sonda sonda = new Sonda();
        sonda.setIdSonda(idNormalizado);
        aplicarCampos(sonda, req);
        try {
            if (sondaRepository.insertarNueva(sonda.getIdSonda(), sonda.getCuadrante(),
                    sonda.getLatitud(), sonda.getLongitud(), sonda.getEstado()) != 1)
                throw new IllegalStateException("Alta de sonda sin inserción");
        } catch (org.springframework.dao.DataIntegrityViolationException ex) {
            throw ApiException.conflict("No se pudo registrar la sonda; verifica que el ID no exista");
        }
        registrarLecturaSiActiva(sonda, req.profundidadActual());
        auditoria.cambio("SONDA_ALTA", sonda.getIdSonda(), "Estado: " + sonda.getEstado());
        return toDto(sonda);
    }

    /** HU-11: edición de sonda. El ID no cambia. */
    @Transactional
    public SondaDTO actualizar(String idSonda, SondaRequest req) {
        return actualizar(idSonda, req, null);
    }

    @Transactional
    public SondaDTO actualizar(String idSonda, SondaRequest req, String revision) {
        modo.exigirEscritura();
        validarLectura(req.profundidadActual());
        validarUbicacion(req);
        Sonda sonda = bloquear(idSonda);
        comprobarRevision(sonda, revision);
        String estadoAnterior = sonda.getEstado();
        java.util.List<String> campos = new java.util.ArrayList<>();
        if (!java.util.Objects.equals(sonda.getCuadrante(), req.cuadrante().trim())) campos.add("cuadrante");
        if (!java.util.Objects.equals(sonda.getLatitud(), req.latitud()) || !java.util.Objects.equals(sonda.getLongitud(), req.longitud())) campos.add("ubicación");
        aplicarCampos(sonda, req);
        if (!estadoAnterior.equals(sonda.getEstado())) campos.add("estado");
        if (req.profundidadActual() != null) campos.add("lectura solicitada");
        sondaRepository.save(sonda);
        registrarLecturaSiActiva(sonda, req.profundidadActual());
        auditoria.cambio("SONDA_EDICION", idSonda, estadoAnterior + " -> " + sonda.getEstado() + "; " + String.join(", ", campos));
        return toDto(sonda);
    }

    // HU-12: retiro lógico sin borrar el historial.
    @Transactional
    public void eliminar(String idSonda) {
        eliminar(idSonda, null);
    }

    @Transactional
    public void eliminar(String idSonda, String revision) {
        modo.exigirEscritura();
        Sonda sonda = bloquear(idSonda);
        comprobarRevision(sonda, revision);
        if ("RETIRADA".equals(sonda.getEstado())) {
            throw ApiException.conflict("La sonda ya se encuentra retirada");
        }
        String estadoAnterior = sonda.getEstado();
        sonda.setEstado("RETIRADA");
        sondaRepository.save(sonda);
        auditoria.cambio("SONDA_RETIRO", idSonda, estadoAnterior + " -> RETIRADA");
    }

    /** RF-04 / RF-05: serie histórica (dia | semana | mes | 6meses | anio). */
    @Transactional(readOnly = true)
    public List<LecturaPuntoDTO> historico(String idSonda, String rango) {
        buscar(idSonda);
        LocalDateTime ahora = LocalDateTime.now();
        LocalDateTime desde = switch (rango) {
            case "dia" -> ahora.minusDays(1);
            case "semana" -> ahora.minusWeeks(1);
            case "mes" -> ahora.minusMonths(1);
            case "6meses" -> ahora.minusMonths(6);
            case "anio" -> ahora.minusYears(1);
            default -> throw ApiException.badRequest("Rango inválido. Usa: dia, semana, mes, 6meses o anio");
        };
        return puntosAcotados(lecturaRepository.proyectarHistorico(idSonda, desde, ahora, LIMITE_HISTORICO));
    }

    /** Fechas calendario inclusivas; no incluye registros futuros. */
    @Transactional(readOnly = true)
    public List<LecturaPuntoDTO> historicoIntervalo(String idSonda, LocalDate desde, LocalDate hasta) {
        var intervalo = IntervaloAnalisis.validar(desde, hasta, LocalDateTime.now());
        buscar(idSonda);
        return puntosAcotados(lecturaRepository.proyectarIntervalo(idSonda, intervalo.inicio(), intervalo.fin(), intervalo.ahora(), LIMITE_HISTORICO));
    }

    // Rechaza series excesivas sin truncar silenciosamente el reporte.
    private List<LecturaPuntoDTO> puntosAcotados(List<LecturaPuntoDTO> datos) {
        if (datos.size() > MAX_HISTORICO)
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "El periodo supera 20,000 lecturas. Selecciona un intervalo más corto.");
        return datos.stream().map(p -> p.profundidadM() != null && !Double.isFinite(p.profundidadM())
            ? new LecturaPuntoDTO(p.fechaHora(), null) : p).toList();
    }

    private Sonda buscar(String idSonda) {
        return sondaRepository.findById(idSonda)
                .orElseThrow(() -> ApiException.notFound("No existe la sonda " + idSonda));
    }

    private Sonda bloquear(String id) {
        return sondaRepository.bloquearPorId(id)
            .orElseThrow(() -> ApiException.notFound("No existe la sonda " + id));
    }

    private static void comprobarRevision(Sonda s, String revision) {
        if (revision != null && !RevisionSonda.calcular(s).equals(revision))
            throw ApiException.conflict("La sonda cambió desde que la consultaste. Cierra el formulario, actualiza y vuelve a editar.");
    }

    private void aplicarCampos(Sonda sonda, SondaRequest req) {
        sonda.setCuadrante(req.cuadrante().trim());
        sonda.setLatitud(req.latitud());
        sonda.setLongitud(req.longitud());
        // Conserva el estado si se omite.
        if (req.estado() != null) sonda.setEstado(req.estado());
    }

    private static void validarUbicacion(SondaRequest req) {
        if (req.latitud() == null || !Double.isFinite(req.latitud()) || Math.abs(req.latitud()) > 90
                || req.longitud() == null || !Double.isFinite(req.longitud()) || Math.abs(req.longitud()) > 180)
            throw ApiException.badRequest("La ubicación debe contener coordenadas finitas y válidas");
    }

    private static void validarLectura(Double profundidad) {
        if (profundidad != null && !Double.isFinite(profundidad)) {
            throw ApiException.badRequest("La lectura debe ser un número finito");
        }
    }

    private void registrarLecturaSiActiva(Sonda sonda, Double profundidad) {
        if (profundidad == null) return;
        if (!"ACTIVA".equals(sonda.getEstado())) {
            throw ApiException.badRequest("Solo las sondas ACTIVAS pueden registrar nuevas lecturas");
        }
        String idSonda = sonda.getIdSonda();
        Double ultima = lecturaRepository.findFirstByIdSondaOrderByFechaHoraDescIdLecturaDesc(idSonda)
                .map(Lectura::getProfundidadM).orElse(null);
        if (ultima == null || !ultima.equals(profundidad)) {
            lecturaRepository.save(new Lectura(idSonda, profundidad, LocalDateTime.now()));
        }
    }

    private SondaDTO toDto(Sonda s) {
        Lectura ultima = lecturaRepository.findFirstByIdSondaOrderByFechaHoraDescIdLecturaDesc(s.getIdSonda())
                .orElse(null);
        return toDto(s, ultima, LocalDateTime.now());
    }

    private SondaDTO toDto(Sonda s, Lectura ultima, LocalDateTime ahora) {
        Double actual = ultima == null || ultima.getProfundidadM() == null || !Double.isFinite(ultima.getProfundidadM()) ? null : ultima.getProfundidadM();
        LocalDateTime fecha = ultima == null ? null : ultima.getFechaHora();
        var evaluacion = reglas.evaluar(s.getEstado(), actual, fecha, ahora);
        boolean enAlerta = evaluacion.nivel() == ReglasAlerta.Nivel.CRITICA;
        boolean evaluada = enAlerta || evaluacion.nivel() == ReglasAlerta.Nivel.NORMAL
                || evaluacion.nivel() == ReglasAlerta.Nivel.ADVERTENCIA;
        return new SondaDTO(s.getIdSonda(), s.getCuadrante(), s.getLatitud(), s.getLongitud(),
                s.getEstado(), actual, enAlerta, fecha, VigenciaLectura.evaluar(fecha, ahora, vigenciaHoras), evaluada, evaluacion.nivel().name(), evaluacion.motivo(), RevisionSonda.calcular(s));
    }
}
