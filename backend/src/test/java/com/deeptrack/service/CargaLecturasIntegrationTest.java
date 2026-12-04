package com.deeptrack.service;

import com.deeptrack.repository.LecturaRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties={
    "spring.datasource.url=jdbc:h2:mem:cargaqa;DB_CLOSE_DELAY=-1",
    "spring.datasource.driver-class-name=org.h2.Driver",
    "spring.datasource.username=sa","spring.datasource.password=",
    "spring.jpa.hibernate.ddl-auto=create-drop"})
@ActiveProfiles("test")
@Transactional
class CargaLecturasIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired LecturaRepository lecturas;
    @Autowired EstadisticasService estadisticas;
    @Autowired ReportesService reportes;
    @Autowired AnalisisService analisis;
    @Autowired SondaService sondas;

    @Test void cargaYEquivalenciaDeAgregados() {
        // 100 sondas, 90 días, 12 lecturas diarias; periodo anterior al mes actual.
        LocalDate inicio=YearMonth.now().minusMonths(4).atDay(1);
        LocalDateTime desde=inicio.atStartOfDay(), fin=desde.plusDays(90);
        jdbc.update("insert into sonda(id_sonda,cuadrante,latitud,longitud,estado) select 'LAB-' || X,'QA',27.3,-109.9,'ACTIVA' from system_range(1,100)");
        jdbc.update("""
            insert into lectura(id_sonda,profundidad_m,fecha_hora)
            select 'LAB-' || s.X, cast(8+s.X*0.12+mod(t.X,12)*0.01 as double),
              dateadd('MINUTE',t.X*120,cast(? as timestamp))
            from system_range(1,100) s cross join system_range(0,1079) t
            """,desde);
        var ids=jdbc.queryForList("select id_sonda from sonda",String.class);
        LocalDateTime ahora=fin;
        long t=System.nanoTime();
        var anteriores=lecturas.findByFechaHoraGreaterThanEqualAndFechaHoraLessThanOrderByFechaHoraAsc(desde,fin);
        var referencia=anteriores.stream().collect(java.util.stream.Collectors.groupingBy(
            com.deeptrack.model.Lectura::getIdSonda,java.util.stream.Collectors.summarizingDouble(com.deeptrack.model.Lectura::getProfundidadM)));
        double msAnterior=(System.nanoTime()-t)/1e6;
        t=System.nanoTime();
        var nuevos=AgregacionLecturas.consultar(lecturas,ids,desde,fin,ahora,AgregacionLecturas.Grupo.SONDA);
        double msNuevo=(System.nanoTime()-t)/1e6;
        assertEquals(108000,anteriores.size()); assertEquals(100,nuevos.size());
        for(var a:nuevos){
            var b=referencia.get(a.idSonda());
            assertEquals(b.getCount(),a.cantidad());
            assertEquals(b.getAverage(),a.promedio(),1e-9);
            assertEquals(b.getMin(),a.minimo(),1e-9);
            assertEquals(b.getMax(),a.maximo(),1e-9);
        }
        var mes=YearMonth.from(inicio);
        var mensual=reportes.reporte(mes.getYear(),mes.getMonthValue());
        assertEquals(100,mensual.sondasConDatos());
        assertEquals(mes.lengthOfMonth()*1200L,mensual.lecturas());
        var comparacion=analisis.consultar(inicio,inicio.plusDays(6),List.of("LAB-1","LAB-100"));
        assertEquals(7,comparacion.series().get(0).dias().size());
        assertEquals(8400,comparacion.cuadrantes().get(0).lecturas());
        assertEquals(100,sondas.listar().size());
        assertEquals(108000,reportes.tendencia(5).meses().stream().mapToLong(p->p.lecturas()).sum());
        System.out.printf(java.util.Locale.ROOT,"CARGA_H2 filas_antes=%d filas_despues=%d ms_antes=%.2f ms_despues=%.2f%n",
            anteriores.size(),nuevos.size(),msAnterior,msNuevo);
    }
    @Test void agregadosNoIncluyenValoresNoFinitos() {
        var fecha=LocalDate.now().minusDays(1).atStartOfDay();
        jdbc.update("insert into sonda(id_sonda,cuadrante,latitud,longitud,estado) values ('LAB-FINITO','QA',27.3,-109.9,'ACTIVA')");
        for(double v:new double[]{-5,3,Double.NaN,Double.POSITIVE_INFINITY,Double.NEGATIVE_INFINITY})
            jdbc.update("insert into lectura(id_sonda,profundidad_m,fecha_hora) values ('LAB-FINITO',?,?)",v,fecha);
        var datos=AgregacionLecturas.consultar(lecturas,List.of("LAB-FINITO"),fecha,fecha.plusDays(1),
            fecha.plusDays(1),AgregacionLecturas.Grupo.SONDA);
        assertEquals(1,datos.size());
        assertEquals(2,datos.get(0).cantidad());
        assertEquals(-1.0,datos.get(0).promedio());
    }
    @Test void ambosHistoricosLimitanLaConsultaSinDevolverReporteParcial() {
        var fecha = LocalDate.now().minusDays(1).atStartOfDay();
        jdbc.update("insert into sonda(id_sonda,cuadrante,latitud,longitud,estado) values ('LAB-LIMITE','QA',27.3,-109.9,'ACTIVA')");
        jdbc.update("""
            insert into lectura(id_sonda,profundidad_m,fecha_hora)
            select 'LAB-LIMITE',12.5,cast(? as timestamp) from system_range(1,20001)
            """,fecha);
        var dos = lecturas.findIntervalo(List.of("LAB-LIMITE"),fecha,fecha.plusDays(1),LocalDateTime.now(),
            org.springframework.data.domain.PageRequest.of(0,2));
        assertEquals(2,dos.size());
        assertEquals(422,assertThrows(com.deeptrack.exception.ApiException.class,
            ()->sondas.historico("LAB-LIMITE","mes")).getStatus().value());
        assertEquals(422,assertThrows(com.deeptrack.exception.ApiException.class,
            ()->sondas.historicoIntervalo("LAB-LIMITE",fecha.toLocalDate(),fecha.toLocalDate())).getStatus().value());
    }
}
