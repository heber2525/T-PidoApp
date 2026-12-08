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

import com.tpido.backend.dto.LineaOfertaPedido;
import com.tpido.backend.dto.LineaPedido;
import com.tpido.backend.dto.NuevoPedido;
import com.tpido.backend.modelo.DetallePedido;
import com.tpido.backend.modelo.Oferta;
import com.tpido.backend.modelo.OfertaPedido;
import com.tpido.backend.modelo.Pedido;
import com.tpido.backend.modelo.Producto;
import com.tpido.backend.repositorio.OfertaRepositorio;
import com.tpido.backend.repositorio.PedidoRepositorio;
import com.tpido.backend.repositorio.ProductoRepositorio;

@Service
public class PedidoServicio {

    private final PedidoRepositorio pedidoRepositorio;
    private final ProductoRepositorio productoRepositorio;
    private final OfertaRepositorio ofertaRepositorio;
    private final ProveedorServicio proveedorServicio;

    public PedidoServicio(PedidoRepositorio pedidoRepositorio,
                          ProductoRepositorio productoRepositorio,
                          OfertaRepositorio ofertaRepositorio,
                          ProveedorServicio proveedorServicio) {
        this.pedidoRepositorio = pedidoRepositorio;
        this.productoRepositorio = productoRepositorio;
        this.ofertaRepositorio = ofertaRepositorio;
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

        List<LineaPedido> lineas = datos.lineas() == null ? List.of() : datos.lineas();
        List<LineaOfertaPedido> lineasOferta = datos.ofertas() == null ? List.of() : datos.ofertas();

        if (lineas.isEmpty() && lineasOferta.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El pedido debe tener al menos un producto o una oferta");
        }

        Pedido pedido = new Pedido();
        pedido.setProveedorId(proveedorId);
        pedido.setFecha(LocalDateTime.now());
        pedido.setEstado("pendiente");
        pedido.setObservaciones(datos.observaciones());

        BigDecimal total = BigDecimal.ZERO;

        for (LineaPedido linea : lineas) {
            Producto producto = productoRepositorio
                    .findByIdAndProveedorIdAndActivoTrue(linea.productoId(), proveedorId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.BAD_REQUEST, "Producto no válido: " + linea.productoId()));

            DetallePedido detalle = new DetallePedido(producto, linea.cantidad(), producto.getPrecio());
            pedido.anadirDetalle(detalle);
            total = total.add(detalle.getSubtotal());
        }

        for (LineaOfertaPedido lineaOferta : lineasOferta) {
            Oferta oferta = ofertaRepositorio.findByIdAndProveedorId(lineaOferta.ofertaId(), proveedorId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.BAD_REQUEST, "Oferta no válida: " + lineaOferta.ofertaId()));

            String estado = oferta.getEstado();
            if (!estado.equals("activa") && !estado.equals("termina_pronto")) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "La oferta " + oferta.getNombre() + " no está activa");
            }

            OfertaPedido ofertaPedido = new OfertaPedido(
                    oferta.getId(), oferta.getNombre(), lineaOferta.cantidad(), oferta.getPrecioPaquete());
            pedido.anadirOferta(ofertaPedido);
            total = total.add(ofertaPedido.getSubtotal());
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
    public Pedido cambiarEstado(Pedido pedido, String estado) {
        pedido.setEstado(estado);
        return pedidoRepositorio.save(pedido);
    }
}