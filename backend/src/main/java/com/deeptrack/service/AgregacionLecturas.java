package com.deeptrack.service;

import com.deeptrack.repository.AgregadoLectura;
import com.deeptrack.repository.LecturaRepository;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

final class AgregacionLecturas {
    enum Grupo { SONDA, MES, DIA }
    private AgregacionLecturas() {}

    static List<AgregadoLectura> consultar(LecturaRepository repo, Collection<String> ids,
            LocalDateTime desde, LocalDateTime fin, LocalDateTime ahora, Grupo grupo) {
        List<AgregadoLectura> datos = LotesSondas.consultar(ids, lote -> switch (grupo) {
            case SONDA -> repo.agregarPorSonda(lote, desde, fin, ahora, -Double.MAX_VALUE, Double.MAX_VALUE);
            case MES -> repo.agregarPorMes(lote, desde, fin, ahora, -Double.MAX_VALUE, Double.MAX_VALUE);
            case DIA -> repo.agregarPorDia(lote, desde, fin, ahora, -Double.MAX_VALUE, Double.MAX_VALUE);
        });
        for (var a : datos) {
            NumerosEstadisticos.finito(a.promedio());
            NumerosEstadisticos.finito(a.minimo());
            NumerosEstadisticos.finito(a.maximo());
        }
        return datos;
    }
}
