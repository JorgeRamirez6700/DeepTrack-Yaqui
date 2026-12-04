package com.deeptrack.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.deeptrack.repository.UsuarioRepository;
import com.deeptrack.model.Usuario;
import jakarta.servlet.http.HttpSession;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:securitytest;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.h2.console.enabled=false"
})
@AutoConfigureMockMvc
class SecurityIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired UsuarioRepository usuarios;

    @Test
    void rechazaConsultasSinAutenticacion() throws Exception {
        mvc.perform(get("/api/sondas")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void rechazaLoginSinCsrf() throws Exception {
        mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"usuario\":\"admin\",\"password\":\"admin123\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void sesionDeAnalistaPuedeLeerPeroNoAdministrarUsuarios() throws Exception {
        MvcResult csrfResult = mvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk()).andReturn();
        MockHttpSession session = (MockHttpSession) csrfResult.getRequest().getSession(false);
        assertNotNull(session);
        JsonNode csrf = json.readTree(csrfResult.getResponse().getContentAsString());
        String token = csrf.get("token").asText();

        mvc.perform(post("/api/auth/login")
                        .session(session)
                        .header("X-CSRF-TOKEN", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usuario\":\"analista\",\"password\":\"analista123\"}"))
                .andExpect(status().isOk());
        token = nuevoToken(session);

        mvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rol").value("ANALISTA"));
        mvc.perform(get("/api/sondas").session(session)).andExpect(status().isOk());
        mvc.perform(get("/api/usuarios").session(session)).andExpect(status().isForbidden());
        mvc.perform(get("/api/auditoria").session(session)).andExpect(status().isForbidden());
        mvc.perform(post("/logout").session(session).header("X-CSRF-TOKEN", token))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk());
        mvc.perform(post("/api/auth/logout").session(session).header("X-CSRF-TOKEN", token))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/sondas")).andExpect(status().isUnauthorized());
    }
    @Test
    void revocaSesionDeUsuarioDesactivado() throws Exception {
        MvcResult csrfResult = mvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk()).andReturn();
        MockHttpSession session = (MockHttpSession) csrfResult.getRequest().getSession(false);
        assertNotNull(session);
        String token = json.readTree(csrfResult.getResponse().getContentAsString()).get("token").asText();
        mvc.perform(post("/api/auth/login").session(session)
                .header("X-CSRF-TOKEN", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"usuario\":\"analista\",\"password\":\"analista123\"}"))
                .andExpect(status().isOk());
        token = nuevoToken(session);

        Usuario usuario = usuarios.findByUsuarioLogin("analista").orElseThrow();
        String estadoOriginal = usuario.getEstado();
        try {
            usuario.setEstado("INACTIVO");
            usuarios.saveAndFlush(usuario);
            mvc.perform(get("/api/sondas").session(session))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.message").value("La sesión ya no es válida"));
        } finally {
            usuario.setEstado(estadoOriginal);
            usuarios.saveAndFlush(usuario);
        }
    }

    @Test
    void revocaSesionCuandoCambiaElRol() throws Exception {
        MvcResult csrfResult = mvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk()).andReturn();
        MockHttpSession session = (MockHttpSession) csrfResult.getRequest().getSession(false);
        String token = json.readTree(csrfResult.getResponse().getContentAsString()).get("token").asText();
        mvc.perform(post("/api/auth/login").session(session)
                .header("X-CSRF-TOKEN", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"usuario\":\"analista\",\"password\":\"analista123\"}"))
                .andExpect(status().isOk());
        token = nuevoToken(session);

        Usuario usuario = usuarios.findByUsuarioLogin("analista").orElseThrow();
        String rolOriginal = usuario.getRol();
        try {
            usuario.setRol("CONSULTA");
            usuarios.saveAndFlush(usuario);
            mvc.perform(get("/api/sondas").session(session))
                    .andExpect(status().isUnauthorized());
        } finally {
            usuario.setRol(rolOriginal);
            usuarios.saveAndFlush(usuario);
        }
    }

    @Test
    void conservaEstadoOmitidoYValidaLecturasFirmadasPorHttp() throws Exception {
        MvcResult csrfResult = mvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk()).andReturn();
        MockHttpSession session = (MockHttpSession) csrfResult.getRequest().getSession(false);
        String token = json.readTree(csrfResult.getResponse().getContentAsString()).get("token").asText();
        mvc.perform(post("/api/auth/login").session(session)
                .header("X-CSRF-TOKEN", token).contentType(MediaType.APPLICATION_JSON)
                .content("{\"usuario\":\"admin\",\"password\":\"admin123\"}"))
                .andExpect(status().isOk());
        token = nuevoToken(session);

        String id = "QA-ISSUES-09-14";
        String path = "/api/sondas/" + id;
        String base = "{\"idSonda\":\"" + id + "\",\"cuadrante\":\"QA\",\"latitud\":27.3,\"longitud\":-109.9";
        // Un número no finito no crea el registro ni una lectura.
        for (String valor : new String[]{"\"NaN\"", "\"Infinity\"", "\"-Infinity\"", "1e400"}) {
            mvc.perform(post("/api/sondas").session(session).header("X-CSRF-TOKEN", token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(base + ",\"profundidadActual\":" + valor + "}"))
                    .andExpect(status().isBadRequest());
        }
        mvc.perform(get(path).session(session)).andExpect(status().isNotFound());

        mvc.perform(post("/api/sondas").session(session).header("X-CSRF-TOKEN", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(base + ",\"profundidadActual\":-12.34}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("ACTIVA"))
                .andExpect(jsonPath("$.profundidadActual").value(-12.34));
        mvc.perform(put(path).session(session).header("X-CSRF-TOKEN", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(base + ",\"profundidadActual\":12.34}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profundidadActual").value(12.34));
        mvc.perform(put(path).session(session).header("X-CSRF-TOKEN", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(base + ",\"profundidadActual\":\"NaN\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(get(path).session(session))
                .andExpect(status().isOk()).andExpect(jsonPath("$.profundidadActual").value(12.34));

        mvc.perform(delete(path).session(session).header("X-CSRF-TOKEN", token))
                .andExpect(status().isNoContent());
        for (String estado : new String[]{"", ",\"estado\":null"}) {
            mvc.perform(put(path).session(session).header("X-CSRF-TOKEN", token)
                    .contentType(MediaType.APPLICATION_JSON).content(base + estado + "}"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("RETIRADA"))
                    .andExpect(jsonPath("$.enAlerta").value(false));
        }
        mvc.perform(put(path).session(session).header("X-CSRF-TOKEN", token)
                .contentType(MediaType.APPLICATION_JSON).content(base + ",\"profundidadActual\":3}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put(path).session(session).header("X-CSRF-TOKEN", token)
                .contentType(MediaType.APPLICATION_JSON).content(base + ",\"estado\":\"ACTIVA\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("ACTIVA"));
        mvc.perform(get(path + "/historico").session(session))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].profundidadM").value(-12.34))
                .andExpect(jsonPath("$[1].profundidadM").value(12.34));
    }

    private String nuevoToken(MockHttpSession session) throws Exception {
        return json.readTree(mvc.perform(get("/api/auth/csrf").session(session))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void auditoriaProtegidaYCsrfRotado() throws Exception {
        MvcResult csrfResult = mvc.perform(get("/api/auth/csrf")).andExpect(status().isOk()).andReturn();
        MockHttpSession session=(MockHttpSession)csrfResult.getRequest().getSession(false);
        String viejo=json.readTree(csrfResult.getResponse().getContentAsString()).get("token").asText();
        mvc.perform(post("/api/auth/login").session(session).header("X-CSRF-TOKEN",viejo)
            .contentType(MediaType.APPLICATION_JSON).content("{\"usuario\":\"admin\",\"password\":\"admin123\"}"))
            .andExpect(status().isOk());
        mvc.perform(post("/api/auth/logout").session(session).header("X-CSRF-TOKEN",viejo)).andExpect(status().isForbidden());
        mvc.perform(get("/api/auditoria").session(session)).andExpect(status().isOk())
            .andExpect(header().string("Cache-Control",org.hamcrest.Matchers.containsString("no-store")))
            .andExpect(jsonPath("$.eventos[0].accion").value("LOGIN_OK"))
            .andExpect(jsonPath("$.eventos[0].actor").value("admin"));
        mvc.perform(get("/api/ruta-no-autorizada").session(session)).andExpect(status().isForbidden());
        session.setAttribute("deeptrack.loginInstant", java.time.Instant.now().minusSeconds(28801));
        mvc.perform(get("/api/sondas").session(session)).andExpect(status().isUnauthorized());
    }
    @Test
    void cambioPasswordMigraHashYRevocaOtrasSesiones() throws Exception {
        Usuario cuenta=new Usuario();
        cuenta.setUsuarioLogin("qa-seguridad");cuenta.setNombreCompleto("QA Seguridad");cuenta.setRol("CONSULTA");
        cuenta.setPasswordHash(new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder().encode("clave-antigua"));
        usuarios.saveAndFlush(cuenta);
        MockHttpSession a=loginQA("qa-seguridad","clave-antigua");
        assertTrue(usuarios.findByUsuarioLogin("qa-seguridad").orElseThrow().getPasswordHash().startsWith("$argon2id$"));
        MockHttpSession b=loginQA("qa-seguridad","clave-antigua");
        mvc.perform(post("/api/auth/password").session(a).header("X-CSRF-TOKEN",nuevoToken(a))
            .contentType(MediaType.APPLICATION_JSON).content("{\"actual\":\"clave-antigua\",\"nueva\":\"frase nueva de seguridad 2026\"}"))
            .andExpect(status().isNoContent());
        mvc.perform(get("/api/sondas").session(b)).andExpect(status().isUnauthorized());
        var nueva=loginQA("qa-seguridad","frase nueva de seguridad 2026");
        mvc.perform(get("/api/sondas").session(nueva)).andExpect(status().isOk());
        mvc.perform(get("/api/auditoria").session(nueva)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/sondas/SN-YQ-012").session(nueva).header("X-CSRF-TOKEN",nuevoToken(nueva))).andExpect(status().isForbidden());
    }
    @Test
    void matrizDePermisosYAdministracionDeCuentas() throws Exception {
        for (String rol : java.util.List.of("ANALISTA", "DIRECTOR", "CONSULTA")) {
            Usuario cuenta = new Usuario();
            cuenta.setUsuarioLogin("qa-matriz-" + rol); cuenta.setNombreCompleto("QA " + rol);
            cuenta.setRol(rol);
            cuenta.setPasswordHash(new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder().encode("qa-matriz-clave"));
            usuarios.saveAndFlush(cuenta);
            var sesion = loginQA(cuenta.getUsuarioLogin(), "qa-matriz-clave");
            mvc.perform(get("/api/sondas").session(sesion)).andExpect(status().isOk());
            mvc.perform(get("/api/usuarios").session(sesion)).andExpect(status().isForbidden());
            mvc.perform(get("/api/auditoria").session(sesion)).andExpect(status().isForbidden());
            mvc.perform(get("/api/salud/lista").session(sesion)).andExpect(status().isForbidden());
            mvc.perform(put("/api/usuarios/" + cuenta.getIdUsuario()).session(sesion)
                .header("X-CSRF-TOKEN", nuevoToken(sesion)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombreCompleto\":\"QA\",\"rol\":\"ADMINISTRADOR\",\"estado\":\"ACTIVO\"}"))
                .andExpect(status().isForbidden());
        }
        var admin = loginQA("admin", "admin123");
        var token = nuevoToken(admin);
        var alta = mvc.perform(post("/api/usuarios").session(admin).header("X-CSRF-TOKEN", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"nombreCompleto\":\"QA Alta\",\"usuarioLogin\":\"qa-matriz-alta\",\"password\":\"frase de seguridad QA\",\"rol\":\"CONSULTA\"}"))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.passwordHash").doesNotExist()).andReturn();
        long id = json.readTree(alta.getResponse().getContentAsString()).get("idUsuario").asLong();
        mvc.perform(put("/api/usuarios/" + id).session(admin).header("X-CSRF-TOKEN", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"nombreCompleto\":\"QA Alta\",\"rol\":\"CONSULTA\",\"estado\":\"INACTIVO\"}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("INACTIVO"));
        long propio = usuarios.findByUsuarioLogin("admin").orElseThrow().getIdUsuario();
        mvc.perform(put("/api/usuarios/" + propio).session(admin).header("X-CSRF-TOKEN", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"nombreCompleto\":\"Admin\",\"rol\":\"CONSULTA\",\"estado\":\"ACTIVO\"}"))
            .andExpect(status().isConflict());
    }

    private MockHttpSession loginQA(String usuario,String password) throws Exception {
        var r=mvc.perform(get("/api/auth/csrf")).andExpect(status().isOk()).andReturn();
        var session=(MockHttpSession)r.getRequest().getSession(false);
        mvc.perform(post("/api/auth/login").session(session)
            .header("X-CSRF-TOKEN",json.readTree(r.getResponse().getContentAsString()).get("token").asText())
            .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(java.util.Map.of("usuario",usuario,"password",password))))
            .andExpect(status().isOk());
        return session;
    }
}
