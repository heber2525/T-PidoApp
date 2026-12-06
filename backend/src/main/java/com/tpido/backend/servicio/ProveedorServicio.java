package com.tpido.backend.servicio;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.tpido.backend.modelo.Proveedor;
import com.tpido.backend.repositorio.ProveedorRepositorio;

@Service
public class ProveedorServicio {

    private final ProveedorRepositorio proveedorRepositorio;
    private final EstablecimientoServicio establecimientoServicio;

    public ProveedorServicio(ProveedorRepositorio proveedorRepositorio,
                             EstablecimientoServicio establecimientoServicio) {
        this.proveedorRepositorio = proveedorRepositorio;
        this.establecimientoServicio = establecimientoServicio;
    }

    public List<Proveedor> listar(UUID usuarioId, String texto) {
        Integer establecimientoId = obtenerIdEstablecimiento(usuarioId);

        if (texto == null || texto.isBlank()) {
            return proveedorRepositorio.findByEstablecimientoIdOrderByNombreComercialAsc(establecimientoId);
        }

        return proveedorRepositorio
                .findByEstablecimientoIdAndNombreComercialContainingIgnoreCaseOrderByNombreComercialAsc(
                        establecimientoId, texto.trim());
    }

    public Proveedor obtener(UUID usuarioId, Integer id) {
        Integer establecimientoId = obtenerIdEstablecimiento(usuarioId);

        return proveedorRepositorio.findByIdAndEstablecimientoId(id, establecimientoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Proveedor no encontrado"));
    }

    public Proveedor crear(UUID usuarioId, Proveedor proveedor) {
        proveedor.setEstablecimientoId(obtenerIdEstablecimiento(usuarioId));
        return proveedorRepositorio.save(proveedor);
    }

    public Proveedor actualizar(UUID usuarioId, Integer id, Proveedor datos) {
        Proveedor proveedor = obtener(usuarioId, id);

        proveedor.setNombreComercial(datos.getNombreComercial());
        proveedor.setNombreEmpresa(datos.getNombreEmpresa());
        proveedor.setCif(datos.getCif());
        proveedor.setPersonaContacto(datos.getPersonaContacto());
        proveedor.setTelefono(datos.getTelefono());
        proveedor.setWhatsapp(datos.getWhatsapp());
        proveedor.setEmail(datos.getEmail());
        proveedor.setDireccion(datos.getDireccion());
        proveedor.setCategoria(datos.getCategoria());
        proveedor.setObservaciones(datos.getObservaciones());

        return proveedorRepositorio.save(proveedor);
    }

    public void eliminar(UUID usuarioId, Integer id) {
        Proveedor proveedor = obtener(usuarioId, id);
        proveedorRepositorio.delete(proveedor);
    }

    private Integer obtenerIdEstablecimiento(UUID usuarioId) {
        return establecimientoServicio.obtenerOCrear(usuarioId).getId();
    }
}