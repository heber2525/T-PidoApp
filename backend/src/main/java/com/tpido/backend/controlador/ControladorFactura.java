package com.tpido.backend.controlador;

import java.util.List;
import java.util.Map;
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
import com.tpido.backend.dto.BorradorFactura;
import com.tpido.backend.dto.EstadoPago;
import com.tpido.backend.dto.NuevaFactura;
import com.tpido.backend.modelo.Albaran;
import com.tpido.backend.modelo.Factura;
import com.tpido.backend.servicio.AlbaranServicio;
import com.tpido.backend.servicio.FacturaServicio;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/proveedores/{proveedorId}/facturas")
public class ControladorFactura {

    private final FacturaServicio facturaServicio;
    private final AlbaranServicio albaranServicio;

    public ControladorFactura(FacturaServicio facturaServicio, AlbaranServicio albaranServicio) {
        this.facturaServicio = facturaServicio;
        this.albaranServicio = albaranServicio;
    }

    @GetMapping
    public List<Factura> listar(@AuthenticationPrincipal Jwt token,
                                @PathVariable Integer proveedorId,
                                @RequestParam(defaultValue = "false") boolean soloPendientes) {
        return facturaServicio.listar(usuario(token), proveedorId, soloPendientes);
    }

    @GetMapping("/albaranes")
    public List<Albaran> albaranes(@AuthenticationPrincipal Jwt token,
                                   @PathVariable Integer proveedorId) {
        return facturaServicio.albaranes(usuario(token), proveedorId);
    }

    @DeleteMapping("/albaranes/{albaranId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarAlbaran(@AuthenticationPrincipal Jwt token,
                                @PathVariable Integer proveedorId,
                                @PathVariable Integer albaranId) {
        albaranServicio.eliminar(usuario(token), proveedorId, albaranId);
    }

    @PostMapping("/leer")
    public BorradorFactura leer(@AuthenticationPrincipal Jwt token,
                                @PathVariable Integer proveedorId,
                                @Valid @RequestBody ArchivoBase64 archivo) {
        return facturaServicio.leer(usuario(token), proveedorId, archivo);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Factura crear(@AuthenticationPrincipal Jwt token,
                         @PathVariable Integer proveedorId,
                         @Valid @RequestBody NuevaFactura datos) {
        return facturaServicio.crear(usuario(token), proveedorId, datos);
    }

    @PutMapping("/{id}/pagada")
    public Factura cambiarPagada(@AuthenticationPrincipal Jwt token,
                                 @PathVariable Integer proveedorId,
                                 @PathVariable Integer id,
                                 @RequestBody EstadoPago datos) {
        return facturaServicio.cambiarPagada(usuario(token), proveedorId, id, datos.pagada());
    }

    @GetMapping("/{id}/archivo")
    public Map<String, String> archivo(@AuthenticationPrincipal Jwt token,
                                       @PathVariable Integer proveedorId,
                                       @PathVariable Integer id) {
        return Map.of("url", facturaServicio.urlArchivo(usuario(token), proveedorId, id));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@AuthenticationPrincipal Jwt token,
                         @PathVariable Integer proveedorId,
                         @PathVariable Integer id) {
        facturaServicio.eliminar(usuario(token), proveedorId, id);
    }

    private UUID usuario(Jwt token) {
        return UUID.fromString(token.getSubject());
    }
}