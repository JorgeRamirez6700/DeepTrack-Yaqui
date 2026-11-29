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
    @Test void limitaOrigenAunqueCambieCuenta(){
        var limite=new LimiteAcceso();
        for(int i=0;i<40;i++)limite.reservar("cuenta"+i,"origen",100);
        assertEquals(429,assertThrows(ApiException.class,()->limite.reservar("otra","origen",101)).getStatus().value());
    }
}
