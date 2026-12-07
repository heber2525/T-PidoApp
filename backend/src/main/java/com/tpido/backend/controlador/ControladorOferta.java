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

import com.tpido.backend.dto.NuevaOferta;
import com.tpido.backend.modelo.Oferta;
import com.tpido.backend.servicio.OfertaServicio;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/proveedores/{proveedorId}/ofertas")
public class ControladorOferta {

    private final OfertaServicio ofertaServicio;

    public ControladorOferta(OfertaServicio ofertaServicio) {
        this.ofertaServicio = ofertaServicio;
    }

    @GetMapping
    public List<Oferta> listar(@AuthenticationPrincipal Jwt token, @PathVariable Integer proveedorId) {
        return ofertaServicio.listar(obtenerUsuarioId(token), proveedorId);
    }

    @GetMapping("/{id}")
    public Oferta obtener(@AuthenticationPrincipal Jwt token,
                          @PathVariable Integer proveedorId,
                          @PathVariable Integer id) {
        return ofertaServicio.obtener(obtenerUsuarioId(token), proveedorId, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Oferta crear(@AuthenticationPrincipal Jwt token,
                        @PathVariable Integer proveedorId,
                        @Valid @RequestBody NuevaOferta datos) {
        return ofertaServicio.crear(obtenerUsuarioId(token), proveedorId, datos);
    }

    @PutMapping("/{id}")
    public Oferta actualizar(@AuthenticationPrincipal Jwt token,
                             @PathVariable Integer proveedorId,
                             @PathVariable Integer id,
                             @Valid @RequestBody NuevaOferta datos) {
        return ofertaServicio.actualizar(obtenerUsuarioId(token), proveedorId, id, datos);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@AuthenticationPrincipal Jwt token,
                         @PathVariable Integer proveedorId,
                         @PathVariable Integer id) {
        ofertaServicio.eliminar(obtenerUsuarioId(token), proveedorId, id);
    }

    private UUID obtenerUsuarioId(Jwt token) {
        return UUID.fromString(token.getSubject());
    }
}