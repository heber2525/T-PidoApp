package com.tpido.backend.dto;

import jakarta.validation.constraints.NotBlank;

public record ArchivoBase64(
        @NotBlank String contenido,
        @NotBlank String tipo) {
}