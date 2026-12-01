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
    private final double umbralAlertaMetros;
    private final long vigenciaHoras;
    private final AuditoriaService auditoria;
    private final ModoOperacion modo;
    private final boolean alertaHabilitada;

    public SondaService(SondaRepository sondaRepository,
                        LecturaRepository lecturaRepository,
                        @Value("${deeptrack.alerta.umbral-metros:20}") double umbralAlertaMetros,
                        @Value("${deeptrack.monitoreo.vigencia-horas:0}") long vigenciaHoras, AuditoriaService auditoria, ModoOperacion modo,
                        @Value("${deeptrack.alerta.habilitada:true}") boolean alertaHabilitada) {
        this.sondaRepository = sondaRepository;
        this.lecturaRepository = lecturaRepository;
        this.umbralAlertaMetros = umbralAlertaMetros;
        this.vigenciaHoras = vigenciaHoras;
        this.auditoria = auditoria;
        this.modo = modo;
        this.alertaHabilitada = alertaHabilitada;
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
        String idNormalizado = req.idSonda().trim();
        if (sondaRepository.existsById(idNormalizado)) {
            throw ApiException.conflict("Ya existe una sonda con el ID " + idNormalizado);
        }
        Sonda sonda = new Sonda();
        sonda.setIdSonda(idNormalizado);
        aplicarCampos(sonda, req);
        sondaRepository.save(sonda);
        registrarLecturaSiActiva(sonda, req.profundidadActual());
        auditoria.cambio("SONDA_ALTA", sonda.getIdSonda(), "Estado: " + sonda.getEstado());
        return toDto(sonda);
    }

    /** HU-11: edición de sonda. El ID no cambia. */
    @Transactional
    public SondaDTO actualizar(String idSonda, SondaRequest req) {
        modo.exigirEscritura();
        validarLectura(req.profundidadActual());
        Sonda sonda = buscar(idSonda);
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
        modo.exigirEscritura();
        Sonda sonda = buscar(idSonda);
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
        return puntosAcotados(lecturaRepository.findByIdSondaAndFechaHoraGreaterThanAndFechaHoraLessThanEqualOrderByFechaHoraAscIdLecturaAsc(idSonda, desde, ahora, LIMITE_HISTORICO));
    }

    /** Fechas calendario inclusivas; no incluye registros futuros. */
    @Transactional(readOnly = true)
    public List<LecturaPuntoDTO> historicoIntervalo(String idSonda, LocalDate desde, LocalDate hasta) {
        var intervalo = IntervaloAnalisis.validar(desde, hasta, LocalDateTime.now());
        buscar(idSonda);
        return puntosAcotados(lecturaRepository.findIntervalo(List.of(idSonda), intervalo.inicio(), intervalo.fin(), intervalo.ahora(), LIMITE_HISTORICO));
    }

    // Rechaza series excesivas sin truncar silenciosamente el reporte.
    private List<LecturaPuntoDTO> puntosAcotados(List<Lectura> datos) {
        if (datos.size() > MAX_HISTORICO)
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "El periodo supera 20,000 lecturas. Selecciona un intervalo más corto.");
        return datos.stream().map(l -> new LecturaPuntoDTO(l.getFechaHora(),
            l.getProfundidadM() != null && Double.isFinite(l.getProfundidadM()) ? l.getProfundidadM() : null)).toList();
    }

    private Sonda buscar(String idSonda) {
        return sondaRepository.findById(idSonda)
                .orElseThrow(() -> ApiException.notFound("No existe la sonda " + idSonda));
    }

    private void aplicarCampos(Sonda sonda, SondaRequest req) {
        sonda.setCuadrante(req.cuadrante().trim());
        sonda.setLatitud(req.latitud());
        sonda.setLongitud(req.longitud());
        // Conserva el estado si se omite.
        if (req.estado() != null) sonda.setEstado(req.estado());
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
        boolean evaluada = alertaHabilitada && "ACTIVA".equals(s.getEstado()) && actual != null
                && Double.isFinite(actual) && fecha != null && !fecha.isAfter(ahora);
        boolean enAlerta = evaluada && actual > umbralAlertaMetros;
        return new SondaDTO(s.getIdSonda(), s.getCuadrante(), s.getLatitud(), s.getLongitud(),
                s.getEstado(), actual, enAlerta, fecha, VigenciaLectura.evaluar(fecha, ahora, vigenciaHoras), evaluada);
    }
}
