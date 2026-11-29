package com.deeptrack.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.nio.charset.StandardCharsets;

@Configuration
public class PasswordConfig {
    @Bean
    public PasswordEncoder passwordEncoder() {
        var moderno = new Argon2PasswordEncoder(16, 32, 1, 19456, 2);
        var legado = new BCryptPasswordEncoder();
        return new PasswordEncoder() {
            public String encode(CharSequence raw) { return moderno.encode(raw); }
            public boolean matches(CharSequence raw, String hash) {
                if (hash == null) return false;
                if (hash.startsWith("$argon2id$")) return moderno.matches(raw, hash);
                if (hash.startsWith("$2a$") || hash.startsWith("$2b$") || hash.startsWith("$2y$")) {
                    return raw.toString().getBytes(StandardCharsets.UTF_8).length <= 72 && legado.matches(raw, hash);
                }
                return false;
            }
            public boolean upgradeEncoding(String hash) {
                return hash != null && (hash.startsWith("$2a$") || hash.startsWith("$2b$") || hash.startsWith("$2y$")
                        || (hash.startsWith("$argon2id$") && moderno.upgradeEncoding(hash)));
            }
        };
    }
}
