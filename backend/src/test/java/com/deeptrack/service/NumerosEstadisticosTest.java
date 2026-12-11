package com.deeptrack.service;

import com.deeptrack.exception.ApiException;
import java.util.stream.DoubleStream;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class NumerosEstadisticosTest {
    @Test void evitaSaturacionDeLong() {
        assertEquals(Double.MAX_VALUE,NumerosEstadisticos.redondear(Double.MAX_VALUE));
        assertEquals(-Double.MAX_VALUE,NumerosEstadisticos.redondear(-Double.MAX_VALUE));
        assertEquals(-2.35,NumerosEstadisticos.redondear(-2.349));
    }
    @Test void mediaFinitaInclusoConExtremosOpuestos() {
        var r=NumerosEstadisticos.resumir(DoubleStream.of(Double.MAX_VALUE,-Double.MAX_VALUE));
        assertEquals(2,r.getCount()); assertEquals(0.0,r.getAverage());
        assertEquals(-Double.MAX_VALUE,r.getMin()); assertEquals(Double.MAX_VALUE,r.getMax());
        assertEquals(0,NumerosEstadisticos.resumir(DoubleStream.empty()).getCount());
    }
    @Test void rechazaAgregadosNoRepresentables() {
        assertEquals(422,assertThrows(ApiException.class,()->NumerosEstadisticos.redondear(Double.NaN)).getStatus().value());
        assertThrows(ApiException.class,()->NumerosEstadisticos.resumir(DoubleStream.of(Double.POSITIVE_INFINITY)));
    }
}
