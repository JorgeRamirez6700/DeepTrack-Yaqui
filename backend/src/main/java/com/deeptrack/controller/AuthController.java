package com.deeptrack.controller;

import com.deeptrack.dto.LoginRequest;
import com.deeptrack.dto.LoginResponse;
import com.deeptrack.service.AuthService;
import com.deeptrack.service.AuditoriaService;
import com.deeptrack.service.LimiteAcceso;
import com.deeptrack.exception.ApiException;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import java.time.Instant;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private static final org.slf4j.Logger LOG = org.slf4j.LoggerFactory.getLogger(AuthController.class);
    private final AuthService authService;

    private final AuditoriaService auditoria;
    private final LimiteAcceso limite;
    private final HttpSessionCsrfTokenRepository csrfRepository;
    public AuthController(AuthService authService, AuditoriaService auditoria, LimiteAcceso limite,
                          HttpSessionCsrfTokenRepository csrfRepository) {
        this.authService = authService;
        this.auditoria = auditoria;
        this.limite = limite;
        this.csrfRepository = csrfRepository;
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of("token", token.getToken(), "headerName", token.getHeaderName());
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest req, HttpServletRequest request, HttpServletResponse response) {
        limite.entrar(req.usuario(), request.getRemoteAddr());
        AuthService.Acceso acceso;
        try {
            acceso = authService.login(req);
        } catch (ApiException ex) {
            auditoria.acceso("NO_AUTENTICADO", "LOGIN_FALLIDO", "", "Credenciales rechazadas");
            throw ex;
        } finally {
            limite.salir();
        }
        LoginResponse user=acceso.usuario();
        auditoria.acceso(user.usuario(), "LOGIN_OK", "", "Acceso correcto");
        HttpSession session = request.getSession(true);
        request.changeSessionId(); // protección ante fijación de sesión
        csrfRepository.saveToken(null, request, response);
        session.setAttribute("deeptrack.loginInstant", Instant.now());
        session.setAttribute("deeptrack.selloSesion", acceso.sello());
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                user, null, java.util.List.of(new SimpleGrantedAuthority("ROLE_" + user.rol())));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
        return user;
    }

    @GetMapping("/me")
    public LoginResponse me(Authentication authentication) {
        return (LoginResponse) authentication.getPrincipal();
    }

    public record CambioPassword(
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max=128) String actual,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(min=15,max=128) String nueva) {}

    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cambiarPassword(@Valid @RequestBody CambioPassword req, Authentication authentication, HttpServletRequest request) {
        LoginResponse p=(LoginResponse)authentication.getPrincipal();
        limite.entrar(p.usuario(), request.getRemoteAddr());
        try { authService.cambiarPassword(p.usuario(), req.actual(), req.nueva()); }
        finally { limite.salir(); }
        var session=request.getSession(false);
        if(session!=null)session.invalidate();
        SecurityContextHolder.clearContext();
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request, Authentication authentication) {
        // El cierre no depende de la disponibilidad de la bitácora.
        try {
            if (authentication != null && authentication.getPrincipal() instanceof LoginResponse p)
                auditoria.acceso(p.usuario(), "LOGOUT", "", "Cierre de sesión");
        } catch (org.springframework.dao.DataAccessException | org.springframework.transaction.TransactionException ex) {
            LOG.warn("No se pudo registrar el cierre de sesión en la bitácora");
        } finally {
            HttpSession session = request.getSession(false);
            if (session != null) session.invalidate();
            SecurityContextHolder.clearContext();
        }
    }
}
