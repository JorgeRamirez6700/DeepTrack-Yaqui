package com.deeptrack.repository;

import com.deeptrack.model.Sonda;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SondaRepository extends JpaRepository<Sonda, String> {
    // Alta estricta: nunca convierte una colisión de ID en actualización.
    @Modifying
    @Query(value = "insert into sonda (id_sonda, cuadrante, latitud, longitud, estado) values (:id, :cuadrante, :latitud, :longitud, :estado)", nativeQuery = true)
    int insertarNueva(@Param("id") String id, @Param("cuadrante") String cuadrante,
                      @Param("latitud") Double latitud, @Param("longitud") Double longitud,
                      @Param("estado") String estado);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select s from Sonda s where s.idSonda = :id")
    java.util.Optional<Sonda> bloquearPorId(@org.springframework.data.repository.query.Param("id") String id);
}
