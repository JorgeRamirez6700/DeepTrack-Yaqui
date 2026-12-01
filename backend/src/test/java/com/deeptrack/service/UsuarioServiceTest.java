package com.deeptrack.service;
import com.deeptrack.dto.UsuarioUpdateRequest;
import com.deeptrack.dto.UsuarioRequest;
import com.deeptrack.exception.ApiException;
import com.deeptrack.model.Usuario;
import com.deeptrack.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class UsuarioServiceTest {
    UsuarioRepository repo = mock(UsuarioRepository.class);
    PasswordEncoder encoder = mock(PasswordEncoder.class);
    UsuarioService service = new UsuarioService(repo, encoder, mock(AuditoriaService.class));
    @Test void rechazaDuplicadoNormalizado() {
        when(repo.existsByUsuarioLogin("ana")).thenReturn(true);
        assertEquals(409, assertThrows(ApiException.class, () -> service.crear(
            new UsuarioRequest("Ana", " ana ", "prueba de seguridad 123", "CONSULTA"))).getStatus().value());
    }
    private Usuario administrador() {
        Usuario u = new Usuario(); u.setIdUsuario(1L); u.setUsuarioLogin("admin"); u.setRol("ADMINISTRADOR");
        when(repo.buscarIdPorLogin("admin")).thenReturn(Optional.of(1L));
        when(repo.bloquearPorId(1L)).thenReturn(Optional.of(u));
        return u;
    }
    @Test void impideDesactivarCuentaPropia() {
        administrador();
        assertEquals(409, assertThrows(ApiException.class, () -> service.actualizar(1L,
            new UsuarioUpdateRequest("Admin", "ADMINISTRADOR", "INACTIVO"), "admin")).getStatus().value());
        verify(repo, never()).save(any());
    }
    @Test void rechazaActorQuePerdioPermisos() {
        Usuario actor = administrador();
        actor.setRol("CONSULTA");
        assertEquals(403, assertThrows(ApiException.class, () -> service.actualizar(1L,
            new UsuarioUpdateRequest("Admin", "ADMINISTRADOR", "ACTIVO"), "admin")).getStatus().value());
        assertEquals(403, assertThrows(ApiException.class, () -> service.crearComoAdministrador(
            new UsuarioRequest("Ana", "ana", "prueba de seguridad 123", "CONSULTA"), "admin")).getStatus().value());
        verify(repo, never()).save(any());
        verify(repo, never()).saveAndFlush(any());
    }
    @Test void impideRetirarRolPropioPorIdentidad() {
        administrador();
        when(repo.buscarIdPorLogin("ADMIN")).thenReturn(Optional.of(1L));
        assertEquals(409, assertThrows(ApiException.class, () -> service.actualizar(1L,
            new UsuarioUpdateRequest("Admin", "CONSULTA", "ACTIVO"), "ADMIN")).getStatus().value());
    }
    @Test void bloqueaEnOrdenEstable() {
        Usuario actor = administrador();
        actor.setIdUsuario(3L);
        when(repo.buscarIdPorLogin("admin")).thenReturn(Optional.of(3L));
        when(repo.bloquearPorId(3L)).thenReturn(Optional.of(actor));
        Usuario destino = new Usuario(); destino.setIdUsuario(2L); destino.setUsuarioLogin("ana"); destino.setRol("CONSULTA");
        when(repo.bloquearPorId(2L)).thenReturn(Optional.of(destino));
        when(repo.save(destino)).thenReturn(destino);
        service.actualizar(2L, new UsuarioUpdateRequest("Ana", "CONSULTA", "INACTIVO"), "admin");
        var orden = inOrder(repo);
        orden.verify(repo).bloquearPorId(2L);
        orden.verify(repo).bloquearPorId(3L);
    }
    @Test void permiteDesactivarOtraCuenta() {
        administrador();
        Usuario u = new Usuario(); u.setIdUsuario(2L); u.setUsuarioLogin("ana"); u.setRol("CONSULTA");
        when(repo.bloquearPorId(2L)).thenReturn(Optional.of(u));
        when(repo.save(u)).thenReturn(u);
        assertEquals("INACTIVO", service.actualizar(2L,
            new UsuarioUpdateRequest("Ana", "CONSULTA", "INACTIVO"), "admin").estado());
    }
}
