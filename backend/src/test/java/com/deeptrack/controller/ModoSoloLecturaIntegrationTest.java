package com.deeptrack.controller;
import com.deeptrack.repository.*;
import com.deeptrack.service.SondaService;
import com.deeptrack.dto.SondaRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.http.MediaType;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:readonlytest;DB_CLOSE_DELAY=-1",
    "spring.jpa.hibernate.ddl-auto=create-drop","deeptrack.telemetria.escritura=false","deeptrack.alerta.habilitada=false"})
@AutoConfigureMockMvc
class ModoSoloLecturaIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired SondaRepository sondas;
    @Autowired LecturaRepository lecturas;
    @Autowired SondaService servicio;

    @Test void administradorNoPuedeEscribirTelemetriaPeroSiConsultar() throws Exception {
        long antes=sondas.count(), registros=lecturas.count();
        mvc.perform(get("/api/salud/viva")).andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("OK"));
        mvc.perform(get("/api/salud/lista")).andExpect(status().isUnauthorized());
        var r=mvc.perform(get("/api/auth/csrf")).andExpect(status().isOk()).andReturn();
        var sesion=(MockHttpSession)r.getRequest().getSession(false);
        mvc.perform(post("/api/auth/login").session(sesion)
            .header("X-CSRF-TOKEN",json.readTree(r.getResponse().getContentAsString()).get("token").asText())
            .contentType(MediaType.APPLICATION_JSON).content("{\"usuario\":\"admin\",\"password\":\"admin123\"}"))
            .andExpect(status().isOk());
        var token=json.readTree(mvc.perform(get("/api/auth/csrf").session(sesion)).andReturn()
            .getResponse().getContentAsString()).get("token").asText();
        mvc.perform(get("/api/configuracion/capacidades").session(sesion)).andExpect(status().isOk())
            .andExpect(jsonPath("$.escrituraSondas").value(false));
        mvc.perform(get("/api/sondas").session(sesion)).andExpect(status().isOk())
            .andExpect(jsonPath("$[0].alertaEvaluada").value(false));
        mvc.perform(get("/api/salud/lista").session(sesion)).andExpect(status().isOk());
        String body="{\"idSonda\":\"QA-RO\",\"cuadrante\":\"QA\",\"latitud\":27.3,\"longitud\":-109.9,\"profundidadActual\":1}";
        mvc.perform(post("/api/sondas").session(sesion).header("X-CSRF-TOKEN",token).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isForbidden());
        mvc.perform(put("/api/sondas/SN-YQ-012").session(sesion).header("X-CSRF-TOKEN",token).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/sondas/SN-YQ-012").session(sesion).header("X-CSRF-TOKEN",token)).andExpect(status().isForbidden());
        assertThrows(com.deeptrack.exception.ApiException.class,()->servicio.crear(new SondaRequest("QA-RO","QA",27.3,-109.9,"ACTIVA",1.0)));
        assertEquals(antes,sondas.count()); assertEquals(registros,lecturas.count());
    }
}
