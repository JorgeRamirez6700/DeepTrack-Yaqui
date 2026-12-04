package com.deeptrack.controller;
import com.deeptrack.config.ModoOperacion;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/configuracion")
public class CapacidadesController {
    private final ModoOperacion modo;
    private final com.deeptrack.service.ReglasAlerta reglas;
    public CapacidadesController(ModoOperacion modo, com.deeptrack.service.ReglasAlerta reglas) {
        this.modo=modo; this.reglas=reglas;
    }
    public record Capacidades(boolean institucional, boolean escrituraSondas, boolean alertaHabilitada, boolean laboratorio) {}
    @GetMapping("/capacidades")
    public Capacidades capacidades() {
        return new Capacidades(modo.institucional(), modo.escrituraSondas(), reglas.criterios().habilitada(), modo.laboratorio());
    }
}
