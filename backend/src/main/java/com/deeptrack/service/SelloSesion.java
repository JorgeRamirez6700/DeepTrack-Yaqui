package com.deeptrack.service;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

public final class SelloSesion {
    private SelloSesion() {}
    public static String de(String hash,String revision) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest((hash+"|"+(revision==null?"":revision)).getBytes(StandardCharsets.UTF_8)));
        } catch(java.security.NoSuchAlgorithmException e){throw new IllegalStateException(e);}
    }
}
