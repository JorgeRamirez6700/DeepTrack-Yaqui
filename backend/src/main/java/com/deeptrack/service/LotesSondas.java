package com.deeptrack.service;

import java.util.*;
import java.util.function.Function;

/** Límite por consulta muy inferior a los 2100 parámetros de SQL Server. */
final class LotesSondas {
    private LotesSondas() {}
    static <T> List<T> consultar(Collection<String> ids, Function<List<String>, List<T>> consulta) {
        List<String> ordenados = ids.stream().distinct().sorted().toList();
        List<T> resultado = new ArrayList<>();
        for (int i = 0; i < ordenados.size(); i += 1000)
            resultado.addAll(consulta.apply(ordenados.subList(i, Math.min(i + 1000, ordenados.size()))));
        return resultado;
    }
}
