package com.deeptrack.repository;

import com.deeptrack.model.Sonda;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SondaRepository extends JpaRepository<Sonda, String> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select s from Sonda s where s.idSonda = :id")
    java.util.Optional<Sonda> bloquearPorId(@org.springframework.data.repository.query.Param("id") String id);
}
