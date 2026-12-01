package com.deeptrack.service;
import org.junit.jupiter.api.Test;
import com.deeptrack.exception.ApiException;
import static org.junit.jupiter.api.Assertions.*;
class LimiteAccesoTest {
    @Test void limitaCuentaAunqueCambieOrigenYExpira(){
        var limite=new LimiteAcceso();
        for(int i=0;i<8;i++)limite.reservar("Cuenta","ip"+i,100);
        assertEquals(429,assertThrows(ApiException.class,()->limite.reservar("CUENTA","otra",101)).getStatus().value());
        assertDoesNotThrow(()->limite.reservar("cuenta","otra",1000));
    }
    @Test void intentosRechazadosTambienConsumenPresupuestoDelOrigen(){
        var limite=new LimiteAcceso();
        for(int i=0;i<8;i++)limite.reservar("cuenta","origen",100);
        for(int i=0;i<32;i++)
            assertEquals(429,assertThrows(ApiException.class,()->limite.reservar("cuenta","origen",101)).getStatus().value());
        assertEquals(429,assertThrows(ApiException.class,()->limite.reservar("otra","origen",102)).getStatus().value());
        assertDoesNotThrow(()->limite.reservar("otra","otro",102));
        assertDoesNotThrow(()->limite.reservar("otra","origen",1000));
    }
    @Test void limitaOrigenAunqueCambieCuenta(){
        var limite=new LimiteAcceso();
        for(int i=0;i<40;i++)limite.reservar("cuenta"+i,"origen",100);
        assertEquals(429,assertThrows(ApiException.class,()->limite.reservar("otra","origen",101)).getStatus().value());
    }
}
