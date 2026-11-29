package com.deeptrack.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name="evento_auditoria", indexes=@Index(name="idx_auditoria_fecha",columnList="fecha_utc"))
public class EventoAuditoria {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;
    @Column(name="fecha_utc", nullable=false) private Instant fechaUtc;
    @Column(nullable=false,length=60) private String actor;
    @Column(nullable=false,length=32) private String accion;
    @Column(nullable=false,length=60) private String objeto;
    @Column(nullable=false,length=200) private String detalle;
    protected EventoAuditoria() {}
    public EventoAuditoria(Instant fechaUtc, String actor, String accion, String objeto, String detalle) {
        this.fechaUtc=fechaUtc; this.actor=actor; this.accion=accion; this.objeto=objeto; this.detalle=detalle;
    }
    public Long getId(){return id;}
    public Instant getFechaUtc(){return fechaUtc;}
    public String getActor(){return actor;}
    public String getAccion(){return accion;}
    public String getObjeto(){return objeto;}
    public String getDetalle(){return detalle;}
}
