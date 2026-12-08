package com.tpido.backend.servicio;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.math.BigDecimal;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.tpido.backend.modelo.HistorialPrecio;
import com.tpido.backend.modelo.Producto;
import com.tpido.backend.repositorio.HistorialPrecioRepositorio;
import com.tpido.backend.repositorio.ProductoRepositorio;

@Service
public class ProductoServicio {

    private final ProductoRepositorio productoRepositorio;
    private final HistorialPrecioRepositorio historialPrecioRepositorio;
    private final ProveedorServicio proveedorServicio;

    public ProductoServicio(ProductoRepositorio productoRepositorio,
                            HistorialPrecioRepositorio historialPrecioRepositorio,
                            ProveedorServicio proveedorServicio) {
        this.productoRepositorio = productoRepositorio;
        this.historialPrecioRepositorio = historialPrecioRepositorio;
        this.proveedorServicio = proveedorServicio;
    }

    public List<Producto> listar(UUID usuarioId, Integer proveedorId, String texto) {
        comprobarProveedor(usuarioId, proveedorId);

        if (texto == null || texto.isBlank()) {
            return productoRepositorio.findByProveedorIdAndActivoTrueOrderByNombreAsc(proveedorId);
        }

        return productoRepositorio
                .findByProveedorIdAndActivoTrueAndNombreContainingIgnoreCaseOrderByNombreAsc(
                        proveedorId, texto.trim());
    }

    public Producto obtener(UUID usuarioId, Integer proveedorId, Integer id) {
        comprobarProveedor(usuarioId, proveedorId);

        return productoRepositorio.findByIdAndProveedorIdAndActivoTrue(id, proveedorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Producto no encontrado"));
    }

    public Producto crear(UUID usuarioId, Integer proveedorId, Producto producto) {
        comprobarProveedor(usuarioId, proveedorId);

        producto.setProveedorId(proveedorId);
        producto.setActivo(true);
        producto.setFechaPrecio(LocalDateTime.now());
        return productoRepositorio.save(producto);
    }

    @Transactional
    public Producto actualizar(UUID usuarioId, Integer proveedorId, Integer id, Producto datos) {
        Producto producto = obtener(usuarioId, proveedorId, id);

        if (producto.getPrecio().compareTo(datos.getPrecio()) != 0) {
            historialPrecioRepositorio.save(
                    new HistorialPrecio(producto.getId(), producto.getPrecio(), datos.getPrecio()));
            producto.setPrecio(datos.getPrecio());
            producto.setFechaPrecio(LocalDateTime.now());
        }

        producto.setNombre(datos.getNombre());
        producto.setDescripcion(datos.getDescripcion());
        producto.setCategoria(datos.getCategoria());
        producto.setReferencia(datos.getReferencia());
        producto.setUnidad(datos.getUnidad());
        producto.setFormato(datos.getFormato());

        return productoRepositorio.save(producto);
    }
    @Transactional
    public Producto cambiarPrecio(UUID usuarioId, Integer proveedorId, Integer id, BigDecimal nuevoPrecio) {
        Producto producto = obtener(usuarioId, proveedorId, id);

        if (producto.getPrecio().compareTo(nuevoPrecio) != 0) {
            historialPrecioRepositorio.save(
                    new HistorialPrecio(producto.getId(), producto.getPrecio(), nuevoPrecio));
            producto.setPrecio(nuevoPrecio);
            producto.setFechaPrecio(LocalDateTime.now());
        }

        return productoRepositorio.save(producto);
    }

    public void eliminar(UUID usuarioId, Integer proveedorId, Integer id) {
        Producto producto = obtener(usuarioId, proveedorId, id);
        producto.setActivo(false);
        productoRepositorio.save(producto);
    }

    public List<HistorialPrecio> historial(UUID usuarioId, Integer proveedorId, Integer id) {
        Producto producto = obtener(usuarioId, proveedorId, id);
        return historialPrecioRepositorio.findByProductoIdOrderByFechaDesc(producto.getId());
    }

    private void comprobarProveedor(UUID usuarioId, Integer proveedorId) {
        proveedorServicio.obtener(usuarioId, proveedorId);
    }
}