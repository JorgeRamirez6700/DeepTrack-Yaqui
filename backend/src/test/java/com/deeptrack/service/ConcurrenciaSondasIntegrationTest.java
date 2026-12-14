package com.deeptrack.service;

import com.deeptrack.dto.SondaRequest;
import com.deeptrack.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties={
    "spring.datasource.url=jdbc:h2:mem:concurrenciaqa;DB_CLOSE_DELAY=-1",
    "spring.datasource.driver-class-name=org.h2.Driver",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "spring.h2.console.enabled=false",
    "deeptrack.telemetria.escritura=true"
})
@ActiveProfiles("test")
class ConcurrenciaSondasIntegrationTest {
    @Autowired SondaService service;

    private String id() {
        return "QA-" + UUID.randomUUID().toString().substring(0, 12);
    }
    private SondaRequest req(String id, String cuadrante, Double lectura) {
        return new SondaRequest(id, cuadrante, 27.3, -109.9, "ACTIVA", lectura);
    }

    @Test
    void dosEdicionesConcurrentesConMismaRevisionSoloAceptanUna() throws Exception {
        String id = id();
        var original = service.crear(req(id, "A1", 10.0));
        var listos = new CountDownLatch(2);
        var inicio = new CountDownLatch(1);
        var pool = Executors.newFixedThreadPool(2);
        try {
            List<Future<Integer>> resultados = new ArrayList<>();
            for (int i=0;i<2;i++) {
                final int n=i;
                resultados.add(pool.submit(() -> {
                    listos.countDown();
                    if (!inicio.await(10, TimeUnit.SECONDS)) throw new AssertionError("Barrera agotada");
                    try {
                        service.actualizar(id, req(id, "B"+n, 20.0+n), original.revisionEdicion());
                        return 200;
                    } catch (ApiException e) { return e.getStatus().value(); }
                }));
            }
            assertTrue(listos.await(10, TimeUnit.SECONDS));
            inicio.countDown();
            List<Integer> estados = new ArrayList<>();
            for (var f : resultados) estados.add(f.get(30,TimeUnit.SECONDS));
            estados.sort(Integer::compareTo);
            assertEquals(List.of(200,409),estados);
            assertEquals(2,service.historico(id,"dia").size());
            var finalDto=service.obtener(id);
            assertNotEquals(original.revisionEdicion(),finalDto.revisionEdicion());
            assertEquals(finalDto.cuadrante().equals("B0") ? 20.0 : 21.0,finalDto.profundidadActual());
        } finally {
            inicio.countDown();
            pool.shutdownNow();
            assertTrue(pool.awaitTermination(10,TimeUnit.SECONDS));
        }
    }

    @Test
    void ochoLectoresConcurrentesConservanHistoricoCompleto() throws Exception {
        String id = id();
        var actual=service.crear(req(id,"QA",-5.0));
        for(int i=0;i<15;i++) actual=service.actualizar(id,req(id,"QA",(double)i),actual.revisionEdicion());
        var pool=Executors.newFixedThreadPool(8);
        var inicio=new CountDownLatch(1);
        try {
            List<Future<Integer>> trabajos=new ArrayList<>();
            for(int i=0;i<8;i++) trabajos.add(pool.submit(()->{
                if(!inicio.await(10,TimeUnit.SECONDS)) throw new AssertionError("Barrera agotada");
                int consultas=0;
                for(int j=0;j<10;j++){
                    var puntos=service.historico(id,"dia");
                    assertEquals(16,puntos.size());
                    assertEquals(-5.0,puntos.get(0).profundidadM());
                    assertEquals(14.0,puntos.get(15).profundidadM());
                    consultas++;
                }
                return consultas;
            }));
            long t=System.nanoTime();
            inicio.countDown();
            int total=0;
            for(var f:trabajos) total+=f.get(45,TimeUnit.SECONDS);
            assertEquals(80,total);
            System.out.printf(java.util.Locale.ROOT,"ESTRES_H2 lectores=8 consultas=%d ms=%.2f%n",total,(System.nanoTime()-t)/1e6);
        } finally {
            inicio.countDown();
            pool.shutdownNow();
            assertTrue(pool.awaitTermination(10,TimeUnit.SECONDS));
        }
    }
    @Test
    void altasConcurrentesDeMismoIdNoSobrescribenNiDuplicanLecturas() throws Exception {
        String id = id();
        var listos = new CountDownLatch(2);
        var inicio = new CountDownLatch(1);
        var pool = Executors.newFixedThreadPool(2);
        try {
            List<Future<Integer>> trabajos = new ArrayList<>();
            for (int i = 0; i < 2; i++) {
                final int n = i;
                trabajos.add(pool.submit(() -> {
                    listos.countDown();
                    if (!inicio.await(10, TimeUnit.SECONDS)) throw new AssertionError("Barrera agotada");
                    try {
                        service.crear(req(id, "C" + n, 30.0 + n));
                        return 201;
                    } catch (ApiException e) { return e.getStatus().value(); }
                }));
            }
            assertTrue(listos.await(10, TimeUnit.SECONDS));
            inicio.countDown();
            List<Integer> estados = new ArrayList<>();
            for (var tarea : trabajos) estados.add(tarea.get(30, TimeUnit.SECONDS));
            estados.sort(Integer::compareTo);
            assertEquals(List.of(201, 409), estados);
            var sonda = service.obtener(id);
            var puntos = service.historico(id, "dia");
            assertEquals(1, puntos.size());
            assertEquals(sonda.cuadrante().equals("C0") ? 30.0 : 31.0, puntos.get(0).profundidadM());
            assertEquals(puntos.get(0).profundidadM(), sonda.profundidadActual());
        } finally {
            inicio.countDown();
            pool.shutdownNow();
            assertTrue(pool.awaitTermination(10, TimeUnit.SECONDS));
        }
    }
}
