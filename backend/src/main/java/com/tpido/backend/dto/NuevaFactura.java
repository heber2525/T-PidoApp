package com.tpido.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;

public record NuevaFactura(
        @NotBlank String rutaArchivo,
        @NotBlank String tipoArchivo,
        String numero,
        LocalDate fecha,
        BigDecimal baseImponible,
        BigDecimal total,
        Integer albaranId) {
}