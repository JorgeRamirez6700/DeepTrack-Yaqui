package com.deeptrack.controller;
import com.deeptrack.config.ModoOperacion;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/configuracion")
public class CapacidadesController {
    private final ModoOperacion modo;
    private final boolean alertas;
    public CapacidadesController(ModoOperacion modo, @Value("${deeptrack.alerta.habilitada:true}") boolean alertas) {
        this.modo=modo; this.alertas=alertas;
    }
    public record Capacidades(boolean institucional, boolean escrituraSondas, boolean alertaHabilitada, boolean laboratorio) {}
    @GetMapping("/capacidades")
    public Capacidades capacidades() {
        return new Capacidades(modo.institucional(), modo.escrituraSondas(), alertas, modo.laboratorio());
    }
}
