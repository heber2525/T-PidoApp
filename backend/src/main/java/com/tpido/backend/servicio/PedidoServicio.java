package com.tpido.backend.servicio;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.tpido.backend.dto.LineaPedido;
import com.tpido.backend.dto.NuevoPedido;
import com.tpido.backend.modelo.DetallePedido;
import com.tpido.backend.modelo.Pedido;
import com.tpido.backend.modelo.Producto;
import com.tpido.backend.repositorio.PedidoRepositorio;
import com.tpido.backend.repositorio.ProductoRepositorio;

@Service
public class PedidoServicio {

    private final PedidoRepositorio pedidoRepositorio;
    private final ProductoRepositorio productoRepositorio;
    private final ProveedorServicio proveedorServicio;

    public PedidoServicio(PedidoRepositorio pedidoRepositorio,
                          ProductoRepositorio productoRepositorio,
                          ProveedorServicio proveedorServicio) {
        this.pedidoRepositorio = pedidoRepositorio;
        this.productoRepositorio = productoRepositorio;
        this.proveedorServicio = proveedorServicio;
    }

    public List<Pedido> listar(UUID usuarioId, Integer proveedorId) {
        proveedorServicio.obtener(usuarioId, proveedorId);
        return pedidoRepositorio.findByProveedorIdOrderByFechaDesc(proveedorId);
    }

    public Pedido obtener(UUID usuarioId, Integer proveedorId, Integer id) {
        proveedorServicio.obtener(usuarioId, proveedorId);
        return pedidoRepositorio.findByIdAndProveedorId(id, proveedorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado"));
    }

    @Transactional
    public Pedido crear(UUID usuarioId, Integer proveedorId, NuevoPedido datos) {
        proveedorServicio.obtener(usuarioId, proveedorId);

        Pedido pedido = new Pedido();
        pedido.setProveedorId(proveedorId);
        pedido.setFecha(LocalDateTime.now());
        pedido.setEstado("pendiente");
        pedido.setObservaciones(datos.observaciones());

        BigDecimal total = BigDecimal.ZERO;

        for (LineaPedido linea : datos.lineas()) {
            Producto producto = productoRepositorio
                    .findByIdAndProveedorIdAndActivoTrue(linea.productoId(), proveedorId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.BAD_REQUEST, "Producto no válido: " + linea.productoId()));

            DetallePedido detalle = new DetallePedido(producto, linea.cantidad(), producto.getPrecio());
            pedido.anadirDetalle(detalle);
            total = total.add(detalle.getSubtotal());
        }

        pedido.setTotal(total.setScale(2, RoundingMode.HALF_UP));
        return pedidoRepositorio.save(pedido);
    }

    public Pedido confirmar(UUID usuarioId, Integer proveedorId, Integer id) {
        Pedido pedido = obtenerPendiente(usuarioId, proveedorId, id);
        pedido.setEstado("enviado");
        pedido.setFecha(LocalDateTime.now());
        return pedidoRepositorio.save(pedido);
    }

    public void cancelar(UUID usuarioId, Integer proveedorId, Integer id) {
        Pedido pedido = obtenerPendiente(usuarioId, proveedorId, id);
        pedidoRepositorio.delete(pedido);
    }

    private Pedido obtenerPendiente(UUID usuarioId, Integer proveedorId, Integer id) {
        Pedido pedido = obtener(usuarioId, proveedorId, id);
        if (!"pendiente".equals(pedido.getEstado())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El pedido ya no está pendiente");
        }
        return pedido;
    }
}