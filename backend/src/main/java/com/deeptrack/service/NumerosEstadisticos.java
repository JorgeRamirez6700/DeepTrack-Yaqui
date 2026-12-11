package com.deeptrack.service;

import com.deeptrack.exception.ApiException;
import org.springframework.http.HttpStatus;
import java.util.stream.DoubleStream;

final class NumerosEstadisticos {
    private NumerosEstadisticos() {}

    static double finito(double n) {
        if (!Double.isFinite(n))
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "No se puede representar el agregado; revisa la calidad de las mediciones");
        return n;
    }

    static double redondear(double n) {
        finito(n);
        // Evita saturar long; a esa magnitud el double ya carece de centésimas.
        if (Math.abs(n) >= Long.MAX_VALUE / 100.0) return n;
        return Math.round(n * 100.0) / 100.0;
    }

    record Resumen(long getCount, double getAverage, double getMin, double getMax) {}

    static Resumen resumir(DoubleStream valores) {
        var iter = valores.iterator();
        long cantidad=0;
        double promedio=0, min=Double.POSITIVE_INFINITY, max=Double.NEGATIVE_INFINITY;
        while (iter.hasNext()) {
            double v=finito(iter.nextDouble());
            cantidad++;
            double diferencia=v-promedio;
            promedio=Double.isFinite(diferencia) ? promedio+diferencia/cantidad
                : promedio*((cantidad-1.0)/cantidad)+v/cantidad;
            min=Math.min(min,v); max=Math.max(max,v);
        }
        return new Resumen(cantidad,finito(promedio),min,max);
    }
}
