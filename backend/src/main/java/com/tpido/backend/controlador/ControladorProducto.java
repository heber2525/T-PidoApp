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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.tpido.backend.modelo.HistorialPrecio;
import com.tpido.backend.modelo.Producto;
import com.tpido.backend.servicio.ProductoServicio;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/proveedores/{proveedorId}/productos")
public class ControladorProducto {

    private final ProductoServicio productoServicio;

    public ControladorProducto(ProductoServicio productoServicio) {
        this.productoServicio = productoServicio;
    }

    @GetMapping
    public List<Producto> listar(@AuthenticationPrincipal Jwt token,
                                 @PathVariable Integer proveedorId,
                                 @RequestParam(required = false) String buscar) {
        return productoServicio.listar(obtenerUsuarioId(token), proveedorId, buscar);
    }

    @GetMapping("/{id}")
    public Producto obtener(@AuthenticationPrincipal Jwt token,
                            @PathVariable Integer proveedorId,
                            @PathVariable Integer id) {
        return productoServicio.obtener(obtenerUsuarioId(token), proveedorId, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Producto crear(@AuthenticationPrincipal Jwt token,
                          @PathVariable Integer proveedorId,
                          @Valid @RequestBody Producto producto) {
        return productoServicio.crear(obtenerUsuarioId(token), proveedorId, producto);
    }

    @PutMapping("/{id}")
    public Producto actualizar(@AuthenticationPrincipal Jwt token,
                               @PathVariable Integer proveedorId,
                               @PathVariable Integer id,
                               @Valid @RequestBody Producto producto) {
        return productoServicio.actualizar(obtenerUsuarioId(token), proveedorId, id, producto);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@AuthenticationPrincipal Jwt token,
                         @PathVariable Integer proveedorId,
                         @PathVariable Integer id) {
        productoServicio.eliminar(obtenerUsuarioId(token), proveedorId, id);
    }

    @GetMapping("/{id}/historial")
    public List<HistorialPrecio> historial(@AuthenticationPrincipal Jwt token,
                                           @PathVariable Integer proveedorId,
                                           @PathVariable Integer id) {
        return productoServicio.historial(obtenerUsuarioId(token), proveedorId, id);
    }

    private UUID obtenerUsuarioId(Jwt token) {
        return UUID.fromString(token.getSubject());
    }
}
