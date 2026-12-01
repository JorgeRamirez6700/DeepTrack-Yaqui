package com.deeptrack.config;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.*;
import static org.junit.jupiter.api.Assertions.*;

class ProduccionConfigTest {
    @Test void urlRestringidaYCertificadoValidado() {
        String base="jdbc:sqlserver://sql.institucion.example:1433;databaseName=DeepTrack_App;encrypt=true;trustServerCertificate=false";
        assertDoesNotThrow(()->ProduccionConfig.validarUrl(base));
        for(String url:new String[]{base.replace("false","true"),base.replace("encrypt=true","encrypt=false"),
            base.replace("DeepTrack_App","BD_Pozos_Yaqui"),base+";trustServerCertificate=true",base+";password=secreto",
            "jdbc:h2:mem:test"})
            assertThrows(IllegalStateException.class,()->ProduccionConfig.validarUrl(url));
    }
    @Test void prodNoHabilitaEscrituraAunqueSeIntente() {
        var env=new MockEnvironment().withProperty("deeptrack.telemetria.escritura","true");
        env.setActiveProfiles("prod","dev");
        var modo=new ModoOperacion(env);
        assertTrue(modo.institucional()); assertFalse(modo.escrituraSondas());
        assertThrows(com.deeptrack.exception.ApiException.class,modo::exigirEscritura);
        assertThrows(IllegalStateException.class,()->new ProduccionConfig().dataSource(env));
    }
    @Test void escrituraSoloEnH2LocalExplicitamenteHabilitado() {
        var env=new MockEnvironment().withProperty("deeptrack.telemetria.escritura","true")
            .withProperty("spring.datasource.url","jdbc:h2:mem:qa");
        env.setActiveProfiles("test");
        assertTrue(new ModoOperacion(env).escrituraSondas());
        env.setProperty("spring.datasource.url","jdbc:sqlserver://sql.example:1433");
        assertFalse(new ModoOperacion(env).escrituraSondas());
    }
    @Test void proxySoloAceptaLoopbackYConfiguracionEsperada() {
        var env = new MockEnvironment()
            .withProperty("server.forward-headers-strategy", "native")
            .withProperty("server.tomcat.remoteip.internal-proxies", "127[.]0[.]0[.]1|::1|0:0:0:0:0:0:0:1")
            .withProperty("server.tomcat.remoteip.protocol-header", "X-Forwarded-Proto")
            .withProperty("server.tomcat.remoteip.remote-ip-header", "X-Forwarded-For");
        assertDoesNotThrow(() -> ProduccionConfig.validarProxy(env));
        var patron = java.util.regex.Pattern.compile(env.getProperty("server.tomcat.remoteip.internal-proxies"));
        for (String ip : new String[]{"127.0.0.1", "::1", "0:0:0:0:0:0:0:1"}) assertTrue(patron.matcher(ip).matches());
        for (String ip : new String[]{"127.0.0.2", "10.0.0.1", "192.168.1.1"}) assertFalse(patron.matcher(ip).matches());
        env.setProperty("server.tomcat.remoteip.trusted-proxies", ".*");
        assertThrows(IllegalStateException.class, () -> ProduccionConfig.validarProxy(env));
        env.setProperty("server.tomcat.remoteip.trusted-proxies", "");
        env.setProperty("server.tomcat.remoteip.internal-proxies", ".*");
        assertThrows(IllegalStateException.class, () -> ProduccionConfig.validarProxy(env));
    }
    @Test void httpsNoConfiaDirectamenteEnCabecera() throws Exception {
        var req=new MockHttpServletRequest("POST","/api/auth/login");
        req.addHeader("X-Forwarded-Proto","https");
        var res=new MockHttpServletResponse();
        new TransporteSeguroFilter(true).doFilter(req,res,new MockFilterChain());
        assertEquals(403,res.getStatus());
        req=new MockHttpServletRequest("GET","/api/salud/viva"); req.setSecure(true);
        res=new MockHttpServletResponse();
        new TransporteSeguroFilter(true).doFilter(req,res,new MockFilterChain());
        assertEquals(200,res.getStatus());
    }
}
