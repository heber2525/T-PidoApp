package com.tpido.backend.dto;

import java.math.BigDecimal;

public record BorradorFactura(
        String rutaArchivo,
        String tipoArchivo,
        String numero,
        String fecha,
        BigDecimal baseImponible,
        BigDecimal total,
        Integer albaranId,
        boolean leidaPorIa) {
}