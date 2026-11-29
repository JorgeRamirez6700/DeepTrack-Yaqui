package com.deeptrack.repository;

import com.deeptrack.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByUsuarioLogin(String usuarioLogin);
    boolean existsByUsuarioLogin(String usuarioLogin);
    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("update Usuario u set u.passwordHash = :nuevo where u.idUsuario = :id and u.passwordHash = :anterior")
    int actualizarHashSiCoincide(@org.springframework.data.repository.query.Param("id") Long id,
            @org.springframework.data.repository.query.Param("anterior") String anterior,
            @org.springframework.data.repository.query.Param("nuevo") String nuevo);
}
