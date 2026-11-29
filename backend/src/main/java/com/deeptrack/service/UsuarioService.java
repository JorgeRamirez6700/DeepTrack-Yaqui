package com.deeptrack.service;

import com.deeptrack.dto.UsuarioDTO;
import com.deeptrack.dto.UsuarioUpdateRequest;
import org.springframework.transaction.annotation.Transactional;
import com.deeptrack.dto.UsuarioRequest;
import com.deeptrack.exception.ApiException;
import com.deeptrack.model.Usuario;
import com.deeptrack.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditoriaService auditoria;

    public UsuarioService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder, AuditoriaService auditoria) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditoria = auditoria;
    }

    public List<UsuarioDTO> listar() {
        return usuarioRepository.findAll().stream().map(this::toDto).toList();
    }

    /** HU-13 / RF-07: alta de usuario (la contraseña se guarda con hash BCrypt). */
    @Transactional
    public UsuarioDTO crear(UsuarioRequest req) {
        String login = req.usuarioLogin().trim();
        if (req.password().codePointCount(0, req.password().length()) < 15 || req.password().length() > 128)
            throw ApiException.badRequest("La contraseña debe tener entre 15 y 128 caracteres");
        if (usuarioRepository.existsByUsuarioLogin(login)) {
            throw ApiException.conflict("Ya existe el usuario " + req.usuarioLogin());
        }
        Usuario u = new Usuario();
        u.setNombreCompleto(req.nombreCompleto().trim());
        u.setUsuarioLogin(login);
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setRol(req.rol() == null ? "CONSULTA" : req.rol());
        u.setEstado("ACTIVO");
        Usuario guardado = usuarioRepository.save(u);
        auditoria.cambio("USUARIO_ALTA", guardado.getUsuarioLogin(), "Rol: " + guardado.getRol());
        return toDto(guardado);
    }

    @Transactional
    public UsuarioDTO actualizar(Long id, UsuarioUpdateRequest req, String actor) {
        Usuario u = usuarioRepository.findById(id)
            .orElseThrow(() -> ApiException.notFound("Usuario no encontrado"));
        if (u.getUsuarioLogin().equals(actor)
                && (!"ADMINISTRADOR".equals(req.rol()) || !"ACTIVO".equals(req.estado()))) {
            throw ApiException.conflict("No puedes desactivar tu cuenta ni retirar tu propio rol de administrador");
        }
        String antes = u.getRol() + "/" + u.getEstado();
        if (!u.getRol().equals(req.rol()) || !u.getEstado().equals(req.estado())) u.renovarRevisionSeguridad();
        u.setNombreCompleto(req.nombreCompleto().trim());
        u.setRol(req.rol());
        u.setEstado(req.estado());
        Usuario guardado = usuarioRepository.save(u);
        auditoria.cambio("USUARIO_EDICION", guardado.getUsuarioLogin(), antes + " -> " + guardado.getRol() + "/" + guardado.getEstado());
        return toDto(guardado);
    }

    private UsuarioDTO toDto(Usuario u) {
        return new UsuarioDTO(u.getIdUsuario(), u.getNombreCompleto(), u.getUsuarioLogin(), u.getRol(), u.getEstado());
    }
}
