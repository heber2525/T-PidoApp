package com.tpido.backend.servicio;

import java.util.UUID;

import org.springframework.stereotype.Service;

import com.tpido.backend.modelo.Establecimiento;
import com.tpido.backend.repositorio.EstablecimientoRepositorio;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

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
    public Establecimiento actualizar(UUID usuarioId, Establecimiento datos) {
        if (datos.getNombre() == null || datos.getNombre().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El nombre es obligatorio");
        }
        Establecimiento establecimiento = obtenerOCrear(usuarioId);
        establecimiento.setNombre(datos.getNombre().trim());
        establecimiento.setDireccion(datos.getDireccion());
        establecimiento.setTelefono(datos.getTelefono());
        return establecimientoRepositorio.save(establecimiento);
    }
}