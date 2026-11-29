package com.deeptrack.repository;
import com.deeptrack.model.EventoAuditoria;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
public interface EventoAuditoriaRepository extends JpaRepository<EventoAuditoria, Long> {
    Page<EventoAuditoria> findByAccion(String accion, Pageable pageable);
}
