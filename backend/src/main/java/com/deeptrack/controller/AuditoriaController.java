package com.deeptrack.controller;
import com.deeptrack.service.AuditoriaService;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/auditoria")
public class AuditoriaController {
    private final AuditoriaService service;
    public AuditoriaController(AuditoriaService service){this.service=service;}
    @GetMapping
    public AuditoriaService.Pagina listar(@RequestParam(defaultValue="0") int pagina,
            @RequestParam(required=false) String accion) {
        return service.listar(pagina,accion);
    }
}
