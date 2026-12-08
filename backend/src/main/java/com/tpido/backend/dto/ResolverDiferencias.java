package com.tpido.backend.dto;

import java.util.List;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;

public record ResolverDiferencias(
        @NotEmpty List<Integer> diferencias,
        @Pattern(regexp = "pedido|reclamado|aceptado") String resolucion,
        Integer pedidoReposicionId) {
}