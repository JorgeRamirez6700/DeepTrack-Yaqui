package com.deeptrack.service;
import org.junit.jupiter.api.Test;
import java.util.*;
import java.util.stream.IntStream;
import static org.junit.jupiter.api.Assertions.*;

class LotesSondasTest {
    @Test void lotesAcotadosSinDuplicarIds() {
        var ids=new ArrayList<>(IntStream.range(0,2501).mapToObj(i->"SN-"+i).toList());
        ids.add("SN-0");
        List<Integer> tamanos=new ArrayList<>();
        var resultado=LotesSondas.consultar(ids,lote->{tamanos.add(lote.size());return lote;});
        assertEquals(List.of(1000,1000,501),tamanos);
        assertEquals(2501,resultado.size());
        assertTrue(LotesSondas.consultar(List.of(),lote->{fail("Consulta vacía");return lote;}).isEmpty());
    }
}
