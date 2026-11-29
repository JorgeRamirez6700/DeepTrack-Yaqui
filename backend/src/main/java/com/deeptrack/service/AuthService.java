package com.deeptrack.service;

import com.deeptrack.dto.LoginRequest;
import com.deeptrack.dto.LoginResponse;
import com.deeptrack.exception.ApiException;
import com.deeptrack.model.Usuario;
import com.deeptrack.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final String hashFicticio;
    private final AuditoriaService auditoria;
    public record Acceso(LoginResponse usuario, String sello) {}

    public AuthService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder, AuditoriaService auditoria) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditoria = auditoria;
        this.hashFicticio = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    /** Valida credenciales y estado. La sesión se crea en AuthController. */
    @Transactional
    public Acceso login(LoginRequest req) {
        Usuario u = usuarioRepository.findByUsuarioLogin(req.usuario().trim()).orElse(null);
        // Ejecutar trabajo criptográfico incluso si la cuenta no existe o está inactiva.
        String hash = u == null || !"ACTIVO".equals(u.getEstado()) ? hashFicticio : u.getPasswordHash();
        boolean coincide = passwordEncoder.matches(req.password(), hash);
        if (u == null || !"ACTIVO".equals(u.getEstado()) || !coincide) {
            throw ApiException.unauthorized("Usuario o contraseña incorrectos");
        }
        if (passwordEncoder.upgradeEncoding(hash)) {
            String nuevo = passwordEncoder.encode(req.password());
            if (usuarioRepository.actualizarHashSiCoincide(u.getIdUsuario(), hash, nuevo) != 1)
                throw ApiException.unauthorized("Usuario o contraseña incorrectos");
            hash = nuevo;
        }
        return new Acceso(new LoginResponse(u.getUsuarioLogin(), u.getNombreCompleto(), u.getRol()),
                SelloSesion.de(hash, u.getRevisionSeguridad()));
    }
    @Transactional
    public void cambiarPassword(String login, String actual, String nueva) {
        if (nueva == null || nueva.codePointCount(0,nueva.length()) < 15 || nueva.length()>128)
            throw ApiException.badRequest("La contraseña debe tener entre 15 y 128 caracteres");
        Usuario u = usuarioRepository.findByUsuarioLogin(login).orElseThrow(() -> ApiException.unauthorized("Credenciales incorrectas"));
        String hash=u.getPasswordHash();
        if (!"ACTIVO".equals(u.getEstado()) || !passwordEncoder.matches(actual,hash))
            throw ApiException.unauthorized("Credenciales incorrectas");
        if (actual.equals(nueva)) throw ApiException.badRequest("Elige una contraseña distinta");
        if (usuarioRepository.actualizarHashSiCoincide(u.getIdUsuario(),hash,passwordEncoder.encode(nueva)) != 1)
            throw ApiException.conflict("La cuenta cambió; vuelve a iniciar sesión");
        auditoria.cambio("PASSWORD_CAMBIO",login,"Contraseña actualizada; revocación de sesiones");
    }
}
