package com.deeptrack.service;

import com.deeptrack.model.Sonda;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

final class RevisionSonda {
    private RevisionSonda() {}

    // Huella de metadatos, no de lecturas ni de una versión monotónica.
    static String calcular(Sonda s) {
        StringBuilder datos = new StringBuilder();
        for (Object v : new Object[]{s.getIdSonda(), s.getCuadrante(), s.getLatitud(), s.getLongitud(), s.getEstado()}) {
            String valor = v == null ? "" : v.toString();
            datos.append(v == null ? -1 : valor.length()).append(':').append(valor);
        }
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(datos.toString().getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no disponible", e);
        }
    }
}
