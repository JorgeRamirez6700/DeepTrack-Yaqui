package com.deeptrack.dto;

import java.time.LocalDateTime;

/** Sonda con su última lectura y bandera de alerta (para mapa y lista). */
public record SondaDTO(
        String idSonda,
        String cuadrante,
        Double latitud,
        Double longitud,
        String estado,
        Double profundidadActual,
        boolean enAlerta,
        LocalDateTime ultimaLecturaFechaHora,
        String vigenciaLectura,
        boolean alertaEvaluada,
        String nivelAlerta,
        String motivoAlerta,
        String revisionEdicion
) {
    public SondaDTO(String idSonda, String cuadrante, Double latitud, Double longitud,
            String estado, Double profundidadActual, boolean enAlerta, LocalDateTime ultimaLecturaFechaHora,
            String vigenciaLectura, boolean alertaEvaluada, String nivelAlerta, String motivoAlerta) {
        this(idSonda, cuadrante, latitud, longitud, estado, profundidadActual, enAlerta,
            ultimaLecturaFechaHora, vigenciaLectura, alertaEvaluada, nivelAlerta, motivoAlerta, null);
    }
}
