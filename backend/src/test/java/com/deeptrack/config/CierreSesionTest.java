package com.deeptrack.config;

import com.deeptrack.controller.AuthController;
import com.deeptrack.dto.LoginResponse;
import com.deeptrack.repository.UsuarioRepository;
import com.deeptrack.service.*;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.mock.web.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CierreSesionTest {
    @Test void soloCsrfYCierreEvitanConsultaDeCuenta() {
        var filtro = new SessionAccountValidationFilter(mock(UsuarioRepository.class));
        assertTrue(filtro.shouldNotFilter(new MockHttpServletRequest("POST", "/api/auth/logout")));
        assertTrue(filtro.shouldNotFilter(new MockHttpServletRequest("GET", "/api/auth/csrf")));
        assertFalse(filtro.shouldNotFilter(new MockHttpServletRequest("GET", "/api/sondas")));
        assertFalse(filtro.shouldNotFilter(new MockHttpServletRequest("POST", "/api/auth/password")));
        assertFalse(filtro.shouldNotFilter(new MockHttpServletRequest("GET", "/api/auth/logout")));
        assertFalse(filtro.shouldNotFilter(new MockHttpServletRequest("POST", "/api/auth/logout/otra")));
    }

    @Test void invalidaSesionAunqueFalleAuditoria() {
        var auditoria = mock(AuditoriaService.class);
        doThrow(new DataAccessResourceFailureException("QA")).when(auditoria).acceso("qa","LOGOUT","","Cierre de sesión");
        var auth = new UsernamePasswordAuthenticationToken(new LoginResponse("qa","QA","CONSULTA"),null,List.of());
        var req = new MockHttpServletRequest("POST","/api/auth/logout");
        var session = new MockHttpSession();
        req.setSession(session);
        SecurityContextHolder.getContext().setAuthentication(auth);
        try {
            var controller = new AuthController(mock(AuthService.class),auditoria,mock(LimiteAcceso.class),new HttpSessionCsrfTokenRepository());
            assertDoesNotThrow(() -> controller.logout(req,auth));
            assertTrue(session.isInvalid());
            assertNull(SecurityContextHolder.getContext().getAuthentication());
        } finally { SecurityContextHolder.clearContext(); }
    }
}
