package com.deeptrack.config;

import jakarta.servlet.http.HttpServletResponse;
import com.deeptrack.repository.UsuarioRepository;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.boot.availability.ApplicationAvailability;
import org.springframework.boot.availability.ReadinessState;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.http.HttpMethod;
import static org.springframework.security.config.Customizer.withDefaults;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;

@Configuration
public class SecurityConfig {
    @Bean
    HttpSessionCsrfTokenRepository csrfRepository() { return new HttpSessionCsrfTokenRepository(); }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, UsuarioRepository usuarios, HttpSessionCsrfTokenRepository csrf, ModoOperacion modo, ApplicationAvailability disponibilidad) throws Exception {
        http
            .addFilterBefore(new TransporteSeguroFilter(modo.institucional(), () -> disponibilidad.getReadinessState() == ReadinessState.ACCEPTING_TRAFFIC), org.springframework.security.web.csrf.CsrfFilter.class)
            .cors(withDefaults())
            .csrf(c -> c.csrfTokenRepository(csrf))
            .headers(h -> h.referrerPolicy(r -> r.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER))
                .contentSecurityPolicy(c -> c.policyDirectives("default-src 'none'; frame-ancestors 'none'; base-uri 'none'")))
            .addFilterBefore(new SessionAccountValidationFilter(usuarios), AuthorizationFilter.class)
            .formLogin(form -> form.disable())
            .httpBasic(basic -> basic.disable())
            .logout(logout -> logout.disable())
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/auth/csrf").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/auth/me", "/api/configuracion/capacidades").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/salud/viva").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/salud/lista").hasRole("ADMINISTRADOR")
                .requestMatchers(HttpMethod.POST, "/api/auth/logout", "/api/auth/password").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/auditoria", "/api/usuarios").hasRole("ADMINISTRADOR")
                .requestMatchers(HttpMethod.POST, "/api/usuarios").hasRole("ADMINISTRADOR")
                .requestMatchers(HttpMethod.PUT, "/api/usuarios/*").hasRole("ADMINISTRADOR")
                .requestMatchers(HttpMethod.GET, "/api/sondas", "/api/sondas/*", "/api/sondas/*/historico", "/api/sondas/*/historico/intervalo",
                    "/api/alertas/criterios", "/api/alertas/*/historial", "/api/estadisticas/resumen", "/api/estadisticas/analisis", "/api/reportes/mensual", "/api/reportes/tendencia").hasAnyRole("ADMINISTRADOR", "ANALISTA", "DIRECTOR", "CONSULTA")
                .requestMatchers(HttpMethod.POST, "/api/sondas").access((a,c) -> new org.springframework.security.authorization.AuthorizationDecision(modo.escrituraSondas() && gestor(a.get())))
                .requestMatchers(HttpMethod.PUT, "/api/sondas/*").access((a,c) -> new org.springframework.security.authorization.AuthorizationDecision(modo.escrituraSondas() && gestor(a.get())))
                .requestMatchers(HttpMethod.DELETE, "/api/sondas/*").access((a,c) -> new org.springframework.security.authorization.AuthorizationDecision(modo.escrituraSondas() && gestor(a.get())))
                .anyRequest().denyAll())
            .exceptionHandling(errors -> errors
                .authenticationEntryPoint((req, res, ex) -> jsonError(res, 401, "Debes iniciar sesión"))
                .accessDeniedHandler((req, res, ex) -> jsonError(res, 403, "No tienes permiso para realizar esta acción")));
        return http.build();
    }

    private static boolean gestor(org.springframework.security.core.Authentication auth) {
        return auth != null && auth.isAuthenticated() && auth.getAuthorities().stream().anyMatch(a ->
                "ROLE_ADMINISTRADOR".equals(a.getAuthority()) || "ROLE_ANALISTA".equals(a.getAuthority()));
    }

    private static void jsonError(HttpServletResponse response, int status, String message) throws java.io.IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"status\":" + status + ",\"message\":\"" + message + "\"}");
    }
}
