package com.deeptrack.service;

import com.deeptrack.config.ModoOperacion;
import com.deeptrack.dto.UsuarioRequest;
import com.deeptrack.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

/** Opt-in: prueba SQL Server REAL, no H2 en modo MSSQL. Nunca se ejecuta en CI habitual. */
@EnabledIfEnvironmentVariable(named="DEEPTRACK_SQL_LAB_TEST",matches="true")
@SpringBootTest
@ActiveProfiles("prod")
class SqlServerLabIntegrationTest {
    @Autowired SondaService sondas;
    @Autowired EstadisticasService estadisticas;
    @Autowired ReportesService reportes;
    @Autowired AnalisisService analisis;
    @Autowired ModoOperacion modo;
    @Autowired UsuarioService usuarios;
    @Autowired UsuarioRepository cuentas;

    @DynamicPropertySource static void soloLab(DynamicPropertyRegistry r) {
        String url=System.getenv("DB_URL"), usuario=System.getenv("DB_USER");
        if(url==null || !url.matches("(?i)jdbc:sqlserver://[a-z0-9.-]+:[0-9]{1,5};databaseName=DeepTrack_App_Lab;encrypt=true;trustServerCertificate=false;?")
                || !"deeptrack_lab_app".equalsIgnoreCase(usuario))
            throw new IllegalStateException("Prueba exclusiva de DeepTrack_App_Lab y login deeptrack_lab_app");
        // Fija la conexión validada: SPRING_DATASOURCE_URL no puede redirigir este test.
        r.add("spring.datasource.url",()->url);
        r.add("spring.datasource.username",()->usuario);
        r.add("spring.datasource.password",()->System.getenv("DB_PASSWORD"));
        r.add("deeptrack.institucional.autorizado",()->true);
    }

    @Test void lecturasReportesYPermisos() {
        assertTrue(modo.institucional()); assertTrue(modo.laboratorio()); assertFalse(modo.escrituraSondas());
        var inventario=sondas.listar();
        assertTrue(inventario.size()>=9);
        assertEquals(2.0,sondas.obtener("LAB-QA-EMPATE").profundidadActual());
        assertNull(sondas.obtener("LAB-QA-C").profundidadActual());
        LocalDate dia=sondas.obtener("LAB-QA-A").ultimaLecturaFechaHora().toLocalDate();
        assertEquals(List.of(10.0,10.0,20.0),sondas.historicoIntervalo("LAB-QA-A",dia,dia).stream().map(p->p.profundidadM()).toList());
        assertEquals(List.of(-2.0),sondas.historicoIntervalo("LAB-QA-B",dia,dia).stream().map(p->p.profundidadM()).toList());
        var resultado=analisis.consultar(dia,dia,List.of("LAB-QA-A","LAB-QA-B","LAB-QA-D"));
        var q=resultado.cuadrantes().stream().filter(x->x.cuadrante().equals("QA")).findFirst().orElseThrow();
        assertEquals(3,q.sondasActivas()); assertEquals(2,q.sondasConDatos()); assertEquals(4,q.lecturas());
        assertEquals(17.0/3,q.promedioM(),1e-9);
        assertEquals(100.0,resultado.series().get(2).dias().get(0).promedioM());
        var esperado=dia.plusDays(8).isAfter(LocalDate.now()) ? List.of(10.0) : List.of(10.0,99.0);
        var hasta=LocalDate.now().isBefore(dia.plusDays(8)) ? LocalDate.now() : dia.plusDays(8);
        assertEquals(esperado,sondas.historicoIntervalo("LAB-QA-FUTURO",dia,hasta).stream().map(p->p.profundidadM()).toList());
        var mes=YearMonth.from(dia);
        var mensual=reportes.reporte(mes.getYear(),mes.getMonthValue());
        assertEquals(3,mensual.sondas().stream().filter(x->x.idSonda().equals("LAB-QA-A")).findFirst().orElseThrow().lecturas());
        assertTrue(mensual.lecturas()>0);
        assertEquals(12,reportes.tendencia(12).meses().size());
        assertNotNull(estadisticas.resumen("mes"));
        assertThrows(com.deeptrack.exception.ApiException.class,modo::exigirEscritura);
    }

    // Solo si se solicita explícitamente; nunca modifica una cuenta ya existente.
    @Test
    @EnabledIfEnvironmentVariable(named="DEEPTRACK_LAB_CREAR_ADMIN",matches="true")
    void crearAdminDeLaboratorio() {
        assertTrue(modo.laboratorio());
        assertFalse(modo.escrituraSondas());
        String password=System.getenv("DEEPTRACK_LAB_ADMIN_PASSWORD");
        if(password==null || password.length()<15 || password.length()>128)
            throw new IllegalStateException("Proporcionar contraseña de laboratorio de 15–128 caracteres");
        if(!cuentas.existsByUsuarioLogin("labadmin"))
            usuarios.crear(new UsuarioRequest("Administrador laboratorio","labadmin",password,"ADMINISTRADOR"));
        assertTrue(cuentas.existsByUsuarioLogin("labadmin"));
    }
}
