package com.deeptrack.config;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;

/** En prod el contenedor reconoce HTTPS únicamente desde el proxy confiable local. */
public final class TransporteSeguroFilter extends OncePerRequestFilter {
    private final boolean obligatorio;
    private final java.util.function.BooleanSupplier disponible;
    public TransporteSeguroFilter(boolean obligatorio, java.util.function.BooleanSupplier disponible) {
        this.obligatorio=obligatorio; this.disponible=disponible;
    }
    @Override protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        if (obligatorio && !req.isSecure()) {
            res.setStatus(403);
            res.setHeader("Cache-Control","no-store");
            res.setContentType("application/json");
            res.setCharacterEncoding("UTF-8");
            res.getWriter().write("{\"status\":403,\"message\":\"Se requiere HTTPS\"}");
            return;
        }
        // No admite operaciones antes de completar los controles de arranque.
        boolean viva = "GET".equals(req.getMethod())
                && (req.getContextPath() + "/api/salud/viva").equals(req.getRequestURI());
        if (obligatorio && !viva && !disponible.getAsBoolean()) {
            res.setStatus(503);
            res.setHeader("Cache-Control","no-store");
            res.setContentType("application/json");
            res.setCharacterEncoding("UTF-8");
            res.getWriter().write("{\"status\":503,\"message\":\"Servicio no disponible temporalmente\"}");
            return;
        }
        chain.doFilter(req,res);
    }
}
