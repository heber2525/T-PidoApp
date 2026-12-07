package com.tpido.backend.servicio;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.tpido.backend.dto.LineaOferta;
import com.tpido.backend.dto.NuevaOferta;
import com.tpido.backend.modelo.Oferta;
import com.tpido.backend.modelo.Producto;
import com.tpido.backend.modelo.ProductoOferta;
import com.tpido.backend.repositorio.OfertaRepositorio;
import com.tpido.backend.repositorio.ProductoRepositorio;

@Service
public class OfertaServicio {

    private final OfertaRepositorio ofertaRepositorio;
    private final ProductoRepositorio productoRepositorio;
    private final ProveedorServicio proveedorServicio;

    public OfertaServicio(OfertaRepositorio ofertaRepositorio,
                          ProductoRepositorio productoRepositorio,
                          ProveedorServicio proveedorServicio) {
        this.ofertaRepositorio = ofertaRepositorio;
        this.productoRepositorio = productoRepositorio;
        this.proveedorServicio = proveedorServicio;
    }

    public List<Oferta> listar(UUID usuarioId, Integer proveedorId) {
        proveedorServicio.obtener(usuarioId, proveedorId);

        List<Oferta> ofertas = new ArrayList<>(ofertaRepositorio.findByProveedorIdOrderByFechaFinAsc(proveedorId));
        ofertas.sort(Comparator.comparingInt(oferta -> ordenEstado(oferta.getEstado())));
        return ofertas;
    }

    public Oferta obtener(UUID usuarioId, Integer proveedorId, Integer id) {
        proveedorServicio.obtener(usuarioId, proveedorId);
        return ofertaRepositorio.findByIdAndProveedorId(id, proveedorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Oferta no encontrada"));
    }

    @Transactional
    public Oferta crear(UUID usuarioId, Integer proveedorId, NuevaOferta datos) {
        proveedorServicio.obtener(usuarioId, proveedorId);

        Oferta oferta = new Oferta();
        oferta.setProveedorId(proveedorId);
        rellenarDatos(oferta, datos, proveedorId);
        return ofertaRepositorio.save(oferta);
    }

    @Transactional
    public Oferta actualizar(UUID usuarioId, Integer proveedorId, Integer id, NuevaOferta datos) {
        Oferta oferta = obtener(usuarioId, proveedorId, id);
        rellenarDatos(oferta, datos, proveedorId);
        return ofertaRepositorio.save(oferta);
    }

    public void eliminar(UUID usuarioId, Integer proveedorId, Integer id) {
        Oferta oferta = obtener(usuarioId, proveedorId, id);
        ofertaRepositorio.delete(oferta);
    }

    private void rellenarDatos(Oferta oferta, NuevaOferta datos, Integer proveedorId) {
        if (datos.fechaFin().isBefore(datos.fechaInicio())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La fecha de fin no puede ser anterior a la de inicio");
        }

        oferta.setNombre(datos.nombre());
        oferta.setDescripcion(datos.descripcion());
        oferta.setPrecioPaquete(datos.precioPaquete());
        oferta.setFechaInicio(datos.fechaInicio());
        oferta.setFechaFin(datos.fechaFin());
        oferta.setCondiciones(datos.condiciones());

        List<ProductoOferta> productos = new ArrayList<>();
        for (LineaOferta linea : datos.productos()) {
            Producto producto = productoRepositorio
                    .findByIdAndProveedorIdAndActivoTrue(linea.productoId(), proveedorId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.BAD_REQUEST, "Producto no válido: " + linea.productoId()));
            productos.add(new ProductoOferta(producto, linea.cantidad()));
        }
        oferta.cambiarProductos(productos);
    }

    private int ordenEstado(String estado) {
        return switch (estado) {
            case "termina_pronto" -> 0;
            case "activa" -> 1;
            case "programada" -> 2;
            default -> 3;
        };
    }
}