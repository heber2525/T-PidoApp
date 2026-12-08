package com.tpido.backend.controlador;

import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tpido.backend.modelo.Establecimiento;
import com.tpido.backend.servicio.EstablecimientoServicio;

@RestController
@RequestMapping("/api/establecimiento")
public class ControladorEstablecimiento {

    private final EstablecimientoServicio establecimientoServicio;

    public ControladorEstablecimiento(EstablecimientoServicio establecimientoServicio) {
        this.establecimientoServicio = establecimientoServicio;
    }

    @GetMapping
    public Establecimiento obtener(@AuthenticationPrincipal Jwt token) {
        return establecimientoServicio.obtenerOCrear(UUID.fromString(token.getSubject()));
    }

    @PutMapping
    public Establecimiento actualizar(@AuthenticationPrincipal Jwt token,
                                      @RequestBody Establecimiento datos) {
        return establecimientoServicio.actualizar(UUID.fromString(token.getSubject()), datos);
    }
}