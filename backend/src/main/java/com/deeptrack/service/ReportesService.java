package com.deeptrack.service;

import com.deeptrack.dto.ResumenMensualDTO;
import com.deeptrack.dto.ResumenMensualDTO.DetalleSondaDTO;
import com.deeptrack.dto.TendenciaMensualDTO;
import com.deeptrack.dto.TendenciaMensualDTO.PuntoMensualDTO;
import com.deeptrack.exception.ApiException;
import com.deeptrack.repository.AgregadoLectura;
import com.deeptrack.model.Sonda;
import com.deeptrack.repository.LecturaRepository;
import com.deeptrack.repository.SondaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Estadística descriptiva: una media por sonda y luego una media de esas medias.
 * No representa una estimación espacial del nivel del acuífero.
 */
@Service
public class ReportesService {
    private final SondaRepository sondas;
    private final LecturaRepository lecturas;

    public ReportesService(SondaRepository sondas, LecturaRepository lecturas) {
        this.sondas = sondas;
        this.lecturas = lecturas;
    }

    @Transactional(readOnly = true)
    public ResumenMensualDTO reporte(int anio, int mes) {
        YearMonth periodo = validarPeriodo(anio, mes);
        Map<String, Sonda> activas = activas();
        var datos = AgregacionLecturas.consultar(lecturas, activas.keySet(), periodo.atDay(1).atStartOfDay(),
            periodo.plusMonths(1).atDay(1).atStartOfDay(), LocalDateTime.now(), AgregacionLecturas.Grupo.SONDA);
        Map<String, AgregadoLectura> grupos = datos.stream()
            .collect(Collectors.toMap(AgregadoLectura::idSonda, a -> a));
        List<DetalleSondaDTO> detalles = activas.values().stream()
            .sorted(Comparator.comparing(Sonda::getIdSonda))
            .map(s -> {
                AgregadoLectura stats = grupos.get(s.getIdSonda());
                return new DetalleSondaDTO(s.getIdSonda(), s.getCuadrante(),
                    stats == null ? 0 : stats.cantidad(),
                    stats == null ? null : round(stats.promedio()),
                    stats == null ? null : round(stats.minimo()),
                    stats == null ? null : round(stats.maximo()));
            }).toList();
        DoubleSummaryStatistics medias = grupos.values().stream()
            .mapToDouble(AgregadoLectura::promedio).summaryStatistics();
        return new ResumenMensualDTO(anio, mes, activas.size(), grupos.size(), datos.stream().mapToLong(AgregadoLectura::cantidad).sum(),
            medias.getCount() == 0 ? null : round(medias.getAverage()), detalles);
    }

    @Transactional(readOnly = true)
    public TendenciaMensualDTO tendencia(int meses) {
        if (meses < 2 || meses > 24)
            throw ApiException.badRequest("El periodo debe abarcar entre 2 y 24 meses");
        YearMonth actual = YearMonth.now();
        YearMonth inicio = actual.minusMonths(meses - 1L);
        Map<String, Sonda> activas = activas();
        var datos = AgregacionLecturas.consultar(lecturas, activas.keySet(), inicio.atDay(1).atStartOfDay(),
            actual.plusMonths(1).atDay(1).atStartOfDay(), LocalDateTime.now(), AgregacionLecturas.Grupo.MES);
        Map<YearMonth, List<AgregadoLectura>> porMes = datos.stream()
            .collect(Collectors.groupingBy(a -> YearMonth.of(a.anio(), a.mes())));
        List<PuntoMensualDTO> puntos = new ArrayList<>();
        for (int i = 0; i < meses; i++) {
            YearMonth mes = inicio.plusMonths(i);
            var porSonda = porMes.getOrDefault(mes, List.of());
            DoubleSummaryStatistics medias = porSonda.stream()
                .mapToDouble(AgregadoLectura::promedio).summaryStatistics();
            long n = porSonda.stream().mapToLong(AgregadoLectura::cantidad).sum();
            puntos.add(new PuntoMensualDTO(mes.toString(), porSonda.size(), n,
                medias.getCount() == 0 ? null : round(medias.getAverage())));
        }
        return new TendenciaMensualDTO(puntos);
    }

    private static YearMonth validarPeriodo(int anio, int mes) {
        if (anio < 2000 || anio > 2100 || mes < 1 || mes > 12)
            throw ApiException.badRequest("Año o mes inválido");
        YearMonth periodo = YearMonth.of(anio, mes);
        if (periodo.isAfter(YearMonth.now()))
            throw ApiException.badRequest("No se permiten meses futuros");
        return periodo;
    }

    private Map<String, Sonda> activas() {
        return sondas.findAll().stream()
            .filter(s -> "ACTIVA".equals(s.getEstado()))
            .collect(Collectors.toMap(Sonda::getIdSonda, s -> s));
    }

    private static double round(double n) {
        return Math.round(n * 100.0) / 100.0;
    }
}
