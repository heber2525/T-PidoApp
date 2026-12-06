package com.tpido.backend.servicio;

import java.util.UUID;

import org.springframework.stereotype.Service;

import com.tpido.backend.modelo.Establecimiento;
import com.tpido.backend.repositorio.EstablecimientoRepositorio;

@Service
public class EstablecimientoServicio {

    private final EstablecimientoRepositorio establecimientoRepositorio;

    public EstablecimientoServicio(EstablecimientoRepositorio establecimientoRepositorio) {
        this.establecimientoRepositorio = establecimientoRepositorio;
    }

    public Establecimiento obtenerOCrear(UUID usuarioId) {
        return establecimientoRepositorio.findByUsuarioId(usuarioId)
                .orElseGet(() -> {
                    Establecimiento nuevo = new Establecimiento();
                    nuevo.setUsuarioId(usuarioId);
                    nuevo.setNombre("Mi establecimiento");
                    return establecimientoRepositorio.save(nuevo);
                });
    }
}