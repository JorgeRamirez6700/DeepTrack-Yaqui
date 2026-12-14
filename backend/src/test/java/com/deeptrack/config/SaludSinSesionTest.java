package com.deeptrack.config;

import com.deeptrack.dto.LoginResponse;
import com.deeptrack.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class SaludSinSesionTest {
    @Test void vivaNoConsultaCuentaAunqueHayaSesion() throws Exception {
        var repo=mock(UsuarioRepository.class);
        var filtro=new SessionAccountValidationFilter(repo);
        var contexto=SecurityContextHolder.createEmptyContext();
        contexto.setAuthentication(new UsernamePasswordAuthenticationToken(
            new LoginResponse("qa","QA","ADMINISTRADOR"), null, List.of()));
        SecurityContextHolder.setContext(contexto);
        try {
            var req=new MockHttpServletRequest("GET","/api/salud/viva");
            var res=new MockHttpServletResponse();
            filtro.doFilter(req,res,new MockFilterChain());
            assertEquals(200,res.getStatus());
            verifyNoInteractions(repo);
        } finally { SecurityContextHolder.clearContext(); }
    }
}
