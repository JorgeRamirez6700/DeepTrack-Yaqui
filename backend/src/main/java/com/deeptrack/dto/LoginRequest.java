package com.deeptrack.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "El usuario es obligatorio") @Size(max=60) String usuario,
        @NotBlank(message = "La contraseña es obligatoria") @Size(max=128) String password
) { }
