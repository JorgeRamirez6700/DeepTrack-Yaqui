package com.deeptrack.service;

import com.deeptrack.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Locale;
import java.util.concurrent.Semaphore;

// Limita intentos y verificaciones concurrentes en una JVM.
@Component
public class LimiteAcceso {
    private static final long VENTANA=900;
    private static final int MAX_CLAVES=4096;
    private record Ventana(long vence,int intentos){}
    private final Map<String,Ventana> cuentas=new HashMap<>(), origenes=new HashMap<>();
    private final Semaphore concurrentes=new Semaphore(4);

    public void entrar(String login,String ip) {
        if(!concurrentes.tryAcquire()) throw limitado();
        try { reservar(login,ip,Instant.now().getEpochSecond()); }
        catch(RuntimeException e){ concurrentes.release(); throw e; }
    }
    public void salir(){concurrentes.release();}

    synchronized void reservar(String login,String ip,long ahora) {
        cuentas.values().removeIf(v->v.vence()<=ahora);
        origenes.values().removeIf(v->v.vence()<=ahora);
        String cuenta=login.trim().toLowerCase(Locale.ROOT);
        if(!disponible(origenes,ip,40)) throw limitado();
        // Cuenta también los intentos rechazados por límite de cuenta.
        incrementar(origenes,ip,ahora);
        if(!disponible(cuentas,cuenta,8)) throw limitado();
        incrementar(cuentas,cuenta,ahora);
    }
    private static boolean disponible(Map<String,Ventana> map,String key,int max){
        Ventana v=map.get(key);
        return v==null ? map.size()<MAX_CLAVES : v.intentos()<max;
    }
    private static void incrementar(Map<String,Ventana> map,String key,long ahora){
        map.compute(key,(k,v)->v==null?new Ventana(ahora+VENTANA,1):new Ventana(v.vence(),v.intentos()+1));
    }
    private static ApiException limitado(){
        return new ApiException(HttpStatus.TOO_MANY_REQUESTS,"Demasiados intentos de acceso. Intenta más tarde.");
    }
}
