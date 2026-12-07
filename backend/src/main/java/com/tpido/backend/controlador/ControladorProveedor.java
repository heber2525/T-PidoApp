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

import com.tpido.backend.dto.ArchivoBase64;
import com.tpido.backend.modelo.Proveedor;
import com.tpido.backend.servicio.ProveedorServicio;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/proveedores")
public class ControladorProveedor {

    private final ProveedorServicio proveedorServicio;

    public ControladorProveedor(ProveedorServicio proveedorServicio) {
        this.proveedorServicio = proveedorServicio;
    }

    @GetMapping
    public List<Proveedor> listar(@AuthenticationPrincipal Jwt token,
                                  @RequestParam(required = false) String buscar) {
        return proveedorServicio.listar(obtenerUsuarioId(token), buscar);
    }

    @GetMapping("/{id}")
    public Proveedor obtener(@AuthenticationPrincipal Jwt token, @PathVariable Integer id) {
        return proveedorServicio.obtener(obtenerUsuarioId(token), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Proveedor crear(@AuthenticationPrincipal Jwt token, @Valid @RequestBody Proveedor proveedor) {
        return proveedorServicio.crear(obtenerUsuarioId(token), proveedor);
    }

    @PutMapping("/{id}")
    public Proveedor actualizar(@AuthenticationPrincipal Jwt token, @PathVariable Integer id,
                                @Valid @RequestBody Proveedor proveedor) {
        return proveedorServicio.actualizar(obtenerUsuarioId(token), id, proveedor);
    }

    @PostMapping("/{id}/logo")
    public Proveedor cambiarLogo(@AuthenticationPrincipal Jwt token,
                                 @PathVariable Integer id,
                                 @Valid @RequestBody ArchivoBase64 archivo) {
        return proveedorServicio.cambiarLogo(obtenerUsuarioId(token), id, archivo);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@AuthenticationPrincipal Jwt token, @PathVariable Integer id) {
        proveedorServicio.eliminar(obtenerUsuarioId(token), id);
    }

    private UUID obtenerUsuarioId(Jwt token) {
        return UUID.fromString(token.getSubject());
    }
}