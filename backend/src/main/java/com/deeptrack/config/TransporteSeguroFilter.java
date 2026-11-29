package com.deeptrack.config;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;

/** En prod el contenedor reconoce HTTPS únicamente desde el proxy confiable local. */
public final class TransporteSeguroFilter extends OncePerRequestFilter {
    private final boolean obligatorio;
    public TransporteSeguroFilter(boolean obligatorio) { this.obligatorio=obligatorio; }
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
        chain.doFilter(req,res);
    }
}
