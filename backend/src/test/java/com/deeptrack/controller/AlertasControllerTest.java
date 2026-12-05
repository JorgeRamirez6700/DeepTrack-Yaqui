package com.deeptrack.controller;

import com.deeptrack.dto.LecturaPuntoDTO;
import com.deeptrack.service.ReglasAlerta;
import com.deeptrack.service.SondaService;
import java.time.LocalDateTime;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AlertasControllerTest {
    @Test void cuentaTodasYConservaSoloLasCienRecientes() {
        var sondas = mock(SondaService.class);
        var inicio = LocalDateTime.now().minusDays(2);
        when(sondas.historico("QA", "mes")).thenReturn(IntStream.range(0, 20000)
            .mapToObj(i -> new LecturaPuntoDTO(inicio.plusSeconds(i), i % 2 == 0 ? 25.0 : 10.0)).toList());
        var r = new AlertasController(new ReglasAlerta(true, "", "20", 0), sondas).historial("QA");
        assertEquals(10000, r.coincidencias());
        assertEquals(100, r.puntos().size());
        assertEquals(inicio.plusSeconds(19998), r.puntos().get(0).fechaHora());
        assertEquals(inicio.plusSeconds(19800), r.puntos().get(99).fechaHora());
    }
}
