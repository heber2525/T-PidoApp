package com.tpido.backend.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record LineaOfertaPedido(
        @NotNull Integer ofertaId,
        @NotNull @Positive BigDecimal cantidad) {
}