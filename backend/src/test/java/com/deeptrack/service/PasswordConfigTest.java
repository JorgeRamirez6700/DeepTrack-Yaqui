package com.deeptrack.service;
import com.deeptrack.config.PasswordConfig;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import static org.junit.jupiter.api.Assertions.*;
class PasswordConfigTest {
    @Test void argon2idYCompatibilidadBcrypt(){
        var e=new PasswordConfig().passwordEncoder();
        String pass="frase de acceso larga y única";
        String a=e.encode(pass), b=e.encode(pass);
        assertTrue(a.startsWith("$argon2id$"));
        assertNotEquals(a,b);
        assertTrue(e.matches(pass,a));
        assertFalse(e.matches("incorrecta",a));
        String legacy=new BCryptPasswordEncoder().encode(pass);
        assertTrue(e.matches(pass,legacy));
        assertTrue(e.upgradeEncoding(legacy));
        assertFalse(e.upgradeEncoding(a));
    }
}
