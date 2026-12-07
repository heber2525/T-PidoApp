package com.tpido.backend.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record LineaPedido(
        @NotNull Integer productoId,
        @NotNull @Positive BigDecimal cantidad) {
}