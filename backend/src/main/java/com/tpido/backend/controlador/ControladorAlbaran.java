package com.tpido.backend.controlador;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.tpido.backend.dto.NuevoAlbaran;
import com.tpido.backend.dto.ResolverDiferencias;
import com.tpido.backend.modelo.Albaran;
import com.tpido.backend.servicio.AlbaranServicio;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/proveedores/{proveedorId}/pedidos/{pedidoId}/albaranes")
public class ControladorAlbaran {

    private final AlbaranServicio albaranServicio;

    public ControladorAlbaran(AlbaranServicio albaranServicio) {
        this.albaranServicio = albaranServicio;
    }

    @GetMapping
    public List<Albaran> listar(@AuthenticationPrincipal Jwt token,
                                @PathVariable Integer proveedorId,
                                @PathVariable Integer pedidoId) {
        return albaranServicio.listar(obtenerUsuarioId(token), proveedorId, pedidoId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Albaran comprobar(@AuthenticationPrincipal Jwt token,
                             @PathVariable Integer proveedorId,
                             @PathVariable Integer pedidoId,
                             @Valid @RequestBody NuevoAlbaran datos) {
        return albaranServicio.comprobar(obtenerUsuarioId(token), proveedorId, pedidoId, datos);
    }

    @PutMapping("/{albaranId}/resolver")
    public Albaran resolver(@AuthenticationPrincipal Jwt token,
                            @PathVariable Integer proveedorId,
                            @PathVariable Integer pedidoId,
                            @PathVariable Integer albaranId,
                            @Valid @RequestBody ResolverDiferencias datos) {
        return albaranServicio.resolver(obtenerUsuarioId(token), proveedorId, pedidoId, albaranId, datos);
    }

    private UUID obtenerUsuarioId(Jwt token) {
        return UUID.fromString(token.getSubject());
    }
}