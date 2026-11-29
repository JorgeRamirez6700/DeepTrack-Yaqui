package com.deeptrack.service;
import com.deeptrack.dto.LoginResponse;
import com.deeptrack.exception.ApiException;
import com.deeptrack.model.EventoAuditoria;
import com.deeptrack.repository.EventoAuditoriaRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import java.time.Instant;
import java.util.List;

@Service
public class AuditoriaService {
    private final EventoAuditoriaRepository repo;
    public AuditoriaService(EventoAuditoriaRepository repo){this.repo=repo;}

    public record Pagina(List<EventoAuditoria> eventos, int pagina, int paginas, long total) {}
    @Transactional(readOnly=true)
    public Pagina listar(int pagina, String accion) {
        if (pagina < 0 || pagina > 10000 || (accion != null && accion.length()>32))
            throw ApiException.badRequest("Filtro de auditoría inválido");
        var p = PageRequest.of(pagina, 50, Sort.by(Sort.Direction.DESC,"id"));
        var r = accion == null || accion.isBlank() ? repo.findAll(p) : repo.findByAccion(accion,p);
        return new Pagina(r.getContent(), r.getNumber(), r.getTotalPages(), r.getTotalElements());
    }

    /** Solo metadatos permitidos; nunca cuerpos de solicitudes, IP, tokens ni contraseñas. */
    @Transactional(propagation=Propagation.MANDATORY)
    public void cambio(String accion,String objeto,String detalle) {
        var auth=SecurityContextHolder.getContext().getAuthentication();
        String actor=auth!=null && auth.getPrincipal() instanceof LoginResponse p ? p.usuario() : "SISTEMA";
        guardar(actor,accion,objeto,detalle);
    }

    @Transactional
    public void acceso(String actor,String accion,String objeto,String detalle) {
        guardar(actor,accion,objeto,detalle);
    }

    private void guardar(String actor,String accion,String objeto,String detalle) {
        repo.save(new EventoAuditoria(Instant.now(), limpiar(actor,60),limpiar(accion,32),limpiar(objeto,60),limpiar(detalle,200)));
    }
    private static String limpiar(String valor,int max) {
        String s=valor==null?"":valor.replaceAll("[\\p{Cntrl}]", " ");
        return s.substring(0,Math.min(s.length(),max));
    }
}
