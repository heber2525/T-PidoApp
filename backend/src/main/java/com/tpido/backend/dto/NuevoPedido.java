package com.tpido.backend.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

public record NuevoPedido(
        String observaciones,
        @NotEmpty(message = "El pedido debe tener al menos un producto") List<@Valid LineaPedido> lineas) {
}