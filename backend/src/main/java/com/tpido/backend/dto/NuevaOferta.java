package com.tpido.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public record NuevaOferta(
        @NotBlank(message = "El nombre es obligatorio") String nombre,
        String descripcion,
        @NotNull @DecimalMin(value = "0.00") BigDecimal precioPaquete,
        @NotNull LocalDate fechaInicio,
        @NotNull LocalDate fechaFin,
        String condiciones,
        @NotEmpty(message = "La oferta debe tener al menos un producto") List<@Valid LineaOferta> productos) {
}