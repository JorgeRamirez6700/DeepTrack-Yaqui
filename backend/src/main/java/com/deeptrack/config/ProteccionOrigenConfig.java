package com.deeptrack.config;

import org.springframework.context.annotation.*;
import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;

/** Bloquea perfiles no productivos apuntando accidentalmente a una BD externa
 * antes de construir el datasource/JPA o ejecutar las semillas. */
@Configuration
public class ProteccionOrigenConfig {
    @Bean
    static BeanFactoryPostProcessor protegerOrigen(Environment env) {
        return factory -> validar(env);
    }

    static void validar(Environment env) {
        if (env.acceptsProfiles(Profiles.of("prod"))) return;
        String url=env.getProperty("spring.datasource.url","");
        if (!env.acceptsProfiles(Profiles.of("dev","test")) || !url.startsWith("jdbc:h2:"))
            throw new IllegalStateException("Fuera de prod solo se permite H2 en dev/test");
        // H2 remoto o URL con scripts INIT no pertenece al contrato local.
        String normal=url.toLowerCase(java.util.Locale.ROOT);
        if (!(normal.startsWith("jdbc:h2:mem:") || normal.startsWith("jdbc:h2:file:"))
                || normal.contains(";init="))
            throw new IllegalStateException("Se requiere H2 local sin scripts de inicialización");
    }
}
