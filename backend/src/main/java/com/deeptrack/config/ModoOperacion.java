package com.deeptrack.config;

import com.deeptrack.exception.ApiException;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
public final class ModoOperacion {
    private final boolean institucional;
    private final boolean escritura;
    private final boolean laboratorio;

    public ModoOperacion(Environment env) {
        institucional = env.acceptsProfiles(Profiles.of("prod"));
        laboratorio = institucional && env.getProperty("spring.datasource.url", "").toLowerCase(java.util.Locale.ROOT).contains(";databasename=deeptrack_app_lab;");
        escritura = !institucional && env.acceptsProfiles(Profiles.of("dev","test"))
                && env.getProperty("deeptrack.telemetria.escritura", Boolean.class, false)
                && env.getProperty("spring.datasource.url", "").startsWith("jdbc:h2:");
    }

    public boolean laboratorio() { return laboratorio; }
    public boolean institucional() { return institucional; }
    public boolean escrituraSondas() { return escritura; }
    public void exigirEscritura() {
        if (!escritura) throw new ApiException(HttpStatus.FORBIDDEN, "La telemetría es de solo lectura");
    }
}
