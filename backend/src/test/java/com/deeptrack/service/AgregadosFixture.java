package com.deeptrack.service;
import com.deeptrack.model.Lectura;
import com.deeptrack.repository.AgregadoLectura;
import java.util.*;
import java.util.stream.Collectors;

/** Construye las proyecciones de prueba a partir de las mediciones explícitas de cada caso. */
final class AgregadosFixture {
    static List<AgregadoLectura> agrupar(Collection<String> ids, List<Lectura> datos, boolean mensual) {
        record Clave(String id, int anio, int mes) {}
        return datos.stream().filter(l -> ids.contains(l.getIdSonda()))
            .collect(Collectors.groupingBy(l -> new Clave(l.getIdSonda(),
                mensual ? l.getFechaHora().getYear() : 0, mensual ? l.getFechaHora().getMonthValue() : 0),
                Collectors.summarizingDouble(Lectura::getProfundidadM)))
            .entrySet().stream().map(e -> new AgregadoLectura(e.getKey().id(),e.getKey().anio(),e.getKey().mes(),0,
                e.getValue().getCount(),e.getValue().getAverage(),e.getValue().getMin(),e.getValue().getMax())).toList();
    }
}
