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

    @Transactional
    public UsuarioDTO crearComoAdministrador(UsuarioRequest req, String actor) {
        Long id = idActor(actor);
        validarAdministrador(usuarioRepository.bloquearPorId(id).orElse(null));
        return crear(req);
    }

    // HU-13: alta de usuario con hash seguro.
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
        Usuario guardado;
        try {
            guardado = usuarioRepository.saveAndFlush(u);
        } catch (org.springframework.dao.DataIntegrityViolationException ex) {
            throw ApiException.conflict("No se pudo crear la cuenta; comprueba que el usuario no exista");
        }
        auditoria.cambio("USUARIO_ALTA", guardado.getUsuarioLogin(), "Rol: " + guardado.getRol());
        return toDto(guardado);
    }

    @Transactional
    public UsuarioDTO actualizar(Long id, UsuarioUpdateRequest req, String actor) {
        Long actorId = idActor(actor);
        // Bloquea actor y destino en orden estable.
        Long primero = Math.min(actorId, id);
        Long segundo = Math.max(actorId, id);
        Usuario a = usuarioRepository.bloquearPorId(primero).orElse(null);
        Usuario b = primero.equals(segundo) ? a : usuarioRepository.bloquearPorId(segundo).orElse(null);
        validarAdministrador(actorId.equals(primero) ? a : b);
        Usuario u = id.equals(primero) ? a : b;
        if (u == null) throw ApiException.notFound("Usuario no encontrado");
        if (id.equals(actorId)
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

    private Long idActor(String actor) {
        if (actor == null) throw sinPermiso();
        return usuarioRepository.buscarIdPorLogin(actor).orElseThrow(UsuarioService::sinPermiso);
    }

    private static void validarAdministrador(Usuario actor) {
        if (actor == null || !"ACTIVO".equals(actor.getEstado()) || !"ADMINISTRADOR".equals(actor.getRol()))
            throw sinPermiso();
    }

    private static ApiException sinPermiso() {
        return new ApiException(org.springframework.http.HttpStatus.FORBIDDEN, "No tienes permiso para administrar cuentas");
    }

    private UsuarioDTO toDto(Usuario u) {
        return new UsuarioDTO(u.getIdUsuario(), u.getNombreCompleto(), u.getUsuarioLogin(), u.getRol(), u.getEstado());
    }
}
