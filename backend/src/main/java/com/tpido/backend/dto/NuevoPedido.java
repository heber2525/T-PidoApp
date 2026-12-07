package com.tpido.backend.dto;

import java.util.List;

import jakarta.validation.Valid;

public record NuevoPedido(
        String observaciones,
        List<@Valid LineaPedido> lineas,
        List<@Valid LineaOfertaPedido> ofertas) {
}