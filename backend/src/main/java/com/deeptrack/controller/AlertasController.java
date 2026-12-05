package com.deeptrack.controller;

import com.deeptrack.service.ReglasAlerta;
import com.deeptrack.service.SondaService;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/alertas")
public class AlertasController {
    private final ReglasAlerta reglas;
    private final SondaService sondas;
    public AlertasController(ReglasAlerta reglas, SondaService sondas) {
        this.reglas = reglas; this.sondas = sondas;
    }

    @GetMapping("/criterios")
    public ReglasAlerta.Criterios criterios() { return reglas.criterios(); }

    public record Punto(LocalDateTime fechaHora, Double profundidadM, String nivel, String motivo) { }
    public record Historial(String idSonda, long coincidencias, List<Punto> puntos) { }

    /** Último mes móvil, reevaluado con límites actuales; no es bitácora de eventos. */
    @GetMapping("/{id}/historial")
    public Historial historial(@PathVariable String id) {
        LocalDateTime ahora = LocalDateTime.now();
        long coincidencias = 0;
        var ultimas = new java.util.ArrayDeque<Punto>(100);
        for (var p : sondas.historico(id, "mes")) {
            var e = reglas.evaluar("ACTIVA", p.profundidadM(), p.fechaHora(), ahora);
            if (e.nivel() != ReglasAlerta.Nivel.CRITICA && e.nivel() != ReglasAlerta.Nivel.ADVERTENCIA) continue;
            coincidencias++;
            if (ultimas.size() == 100) ultimas.removeLast();
            ultimas.addFirst(new Punto(p.fechaHora(), p.profundidadM(), e.nivel().name(), e.motivo()));
        }
        return new Historial(id, coincidencias, List.copyOf(ultimas));
    }
}
