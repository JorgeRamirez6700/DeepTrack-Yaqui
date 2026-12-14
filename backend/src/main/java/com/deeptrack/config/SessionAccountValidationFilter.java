package com.deeptrack.config;

import com.deeptrack.dto.LoginResponse;
import com.deeptrack.model.Usuario;
import com.deeptrack.repository.UsuarioRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.time.Duration;

// Revoca sesiones ante cambios de cuenta o caducidad.
public class SessionAccountValidationFilter extends OncePerRequestFilter {

    private final UsuarioRepository usuarios;

    public SessionAccountValidationFilter(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    // CSRF y logout deben funcionar aun si la base no está disponible.
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String ruta = request.getRequestURI().substring(request.getContextPath().length());
        return ("GET".equals(request.getMethod()) && ("/api/auth/csrf".equals(ruta) || "/api/salud/viva".equals(ruta)))
            || ("POST".equals(request.getMethod()) && "/api/auth/logout".equals(ruta));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getPrincipal() instanceof LoginResponse principal) {
            Usuario actual;
            try { actual = usuarios.findByUsuarioLogin(principal.usuario()).orElse(null); }
            catch (org.springframework.dao.DataAccessException | org.springframework.transaction.CannotCreateTransactionException ex) {
                response.setStatus(503);
                response.setContentType("application/json");
                response.setCharacterEncoding("UTF-8");
                response.getWriter().write("{\"status\":503,\"message\":\"Datos no disponibles temporalmente\"}");
                return;
            }
            var vigente = request.getSession(false);
            Object inicio = vigente == null ? null : vigente.getAttribute("deeptrack.loginInstant");
            boolean vencida = !(inicio instanceof Instant fecha)
                    || !Instant.now().isBefore(fecha.plus(Duration.ofHours(8)));
            if (vencida || actual == null || !"ACTIVO".equals(actual.getEstado())
                    || !principal.rol().equals(actual.getRol())
                    || !com.deeptrack.service.SelloSesion.de(actual.getPasswordHash(), actual.getRevisionSeguridad()).equals(vigente.getAttribute("deeptrack.selloSesion"))) {
                var session = request.getSession(false);
                if (session != null) session.invalidate();
                SecurityContextHolder.clearContext();
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                response.setContentType("application/json");
                response.setCharacterEncoding("UTF-8");
                response.getWriter().write("{\"status\":401,\"message\":\"La sesión ya no es válida\"}");
                return;
            }
        }
        chain.doFilter(request, response);
    }
}
