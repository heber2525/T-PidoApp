package com.tpido.backend.controlador;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.tpido.backend.dto.NuevoPedido;
import com.tpido.backend.modelo.Pedido;
import com.tpido.backend.servicio.PedidoServicio;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/proveedores/{proveedorId}/pedidos")
public class ControladorPedido {

    private final PedidoServicio pedidoServicio;

    public ControladorPedido(PedidoServicio pedidoServicio) {
        this.pedidoServicio = pedidoServicio;
    }

    @GetMapping
    public List<Pedido> listar(@AuthenticationPrincipal Jwt token, @PathVariable Integer proveedorId) {
        return pedidoServicio.listar(obtenerUsuarioId(token), proveedorId);
    }

    @GetMapping("/{id}")
    public Pedido obtener(@AuthenticationPrincipal Jwt token,
                          @PathVariable Integer proveedorId,
                          @PathVariable Integer id) {
        return pedidoServicio.obtener(obtenerUsuarioId(token), proveedorId, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Pedido crear(@AuthenticationPrincipal Jwt token,
                        @PathVariable Integer proveedorId,
                        @Valid @RequestBody NuevoPedido datos) {
        return pedidoServicio.crear(obtenerUsuarioId(token), proveedorId, datos);
    }

    @PutMapping("/{id}/confirmar")
    public Pedido confirmar(@AuthenticationPrincipal Jwt token,
                            @PathVariable Integer proveedorId,
                            @PathVariable Integer id) {
        return pedidoServicio.confirmar(obtenerUsuarioId(token), proveedorId, id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelar(@AuthenticationPrincipal Jwt token,
                         @PathVariable Integer proveedorId,
                         @PathVariable Integer id) {
        pedidoServicio.cancelar(obtenerUsuarioId(token), proveedorId, id);
    }

    private UUID obtenerUsuarioId(Jwt token) {
        return UUID.fromString(token.getSubject());
    }
}