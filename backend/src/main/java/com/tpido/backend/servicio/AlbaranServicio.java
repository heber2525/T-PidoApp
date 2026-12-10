package com.tpido.backend.servicio;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.tpido.backend.dto.ArchivoBase64;
import com.tpido.backend.dto.NuevoAlbaran;
import com.tpido.backend.dto.ResolverDiferencias;
import com.tpido.backend.modelo.Albaran;
import com.tpido.backend.modelo.DetallePedido;
import com.tpido.backend.modelo.DiferenciaAlbaran;
import com.tpido.backend.modelo.Pedido;
import com.tpido.backend.repositorio.AlbaranRepositorio;
import com.tpido.backend.servicio.IaServicio.LecturaAlbaran;
import com.tpido.backend.servicio.IaServicio.LineaEsperada;
import com.tpido.backend.servicio.IaServicio.LineaLeida;

@Service
public class AlbaranServicio {

    private static final String BUCKET_ALBARANES = "albaranes";
    private static final Set<String> TIPOS_IMAGEN = Set.of("image/jpeg", "image/png");
    private static final Set<String> ESTADOS_COMPROBABLES = Set.of("enviado", "con_incidencias");

    private final AlbaranRepositorio albaranRepositorio;
    private final PedidoServicio pedidoServicio;
    private final ProductoServicio productoServicio;
    private final IaServicio iaServicio;
    private final AlmacenamientoServicio almacenamientoServicio;

    public AlbaranServicio(AlbaranRepositorio albaranRepositorio,
                           PedidoServicio pedidoServicio,
                           ProductoServicio productoServicio,
                           IaServicio iaServicio,
                           AlmacenamientoServicio almacenamientoServicio) {
        this.albaranRepositorio = albaranRepositorio;
        this.pedidoServicio = pedidoServicio;
        this.productoServicio = productoServicio;
        this.iaServicio = iaServicio;
        this.almacenamientoServicio = almacenamientoServicio;
    }

    public List<Albaran> listar(UUID usuarioId, Integer proveedorId, Integer pedidoId) {
        pedidoServicio.obtener(usuarioId, proveedorId, pedidoId);
        return albaranRepositorio.findByPedidoIdOrderByFechaSubidaDesc(pedidoId);
    }

    public Albaran comprobar(UUID usuarioId, Integer proveedorId, Integer pedidoId, NuevoAlbaran datos) {
        Pedido pedido = pedidoServicio.obtener(usuarioId, proveedorId, pedidoId);
        if (!ESTADOS_COMPROBABLES.contains(pedido.getEstado())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "pendiente".equals(pedido.getEstado())
                            ? "Solo se pueden comprobar pedidos enviados"
                            : "Este pedido ya está cerrado");
        }
        List<String> rutas = new ArrayList<>();
        long momento = System.currentTimeMillis();
        for (int i = 0; i < datos.paginas().size(); i++) {
            ArchivoBase64 pagina = datos.paginas().get(i);
            byte[] contenido = validarPagina(pagina);
            String extension = pagina.tipo().substring("image/".length());
            String ruta = pedidoId + "-" + momento + "-" + (i + 1) + "." + extension;
            almacenamientoServicio.subir(BUCKET_ALBARANES, ruta, contenido, pagina.tipo());
            rutas.add(ruta);
        }
        List<LineaEsperada> esperadas = new ArrayList<>();
        for (DetallePedido detalle : pedido.getDetalles()) {
            esperadas.add(new LineaEsperada(detalle.getProducto().getId(), detalle.getProducto().getNombre(),
                    detalle.getCantidad(), detalle.getPrecio()));
        }
        LecturaAlbaran lectura = iaServicio.leerAlbaran(datos.paginas(), esperadas);
        Albaran albaran = new Albaran();
        albaran.setPedidoId(pedidoId);
        albaran.setRutaImagen(String.join(",", rutas));
        albaran.setNumero(lectura.numero());
        albaran.setFecha(convertirFecha(lectura.fecha()));

        List<DiferenciaAlbaran> diferencias = comparar(esperadas,
                lectura.lineas() == null ? List.of() : lectura.lineas());
        diferencias.forEach(albaran::anadirDiferencia);
        boolean correcto = diferencias.isEmpty();
        albaran.setEstado(correcto ? "correcto" : "con_diferencias");
        Albaran guardado = albaranRepositorio.save(albaran);
        pedidoServicio.cambiarEstado(pedido, correcto ? "recibido" : "con_incidencias");

        return guardado;
    }

    @Transactional
    public Albaran resolver(UUID usuarioId, Integer proveedorId, Integer pedidoId,
                            Integer albaranId, ResolverDiferencias datos) {
        Pedido pedido = pedidoServicio.obtener(usuarioId, proveedorId, pedidoId);
        if (!"con_incidencias".equals(pedido.getEstado())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este pedido no tiene incidencias pendientes");
        }

        Albaran albaran = albaranRepositorio.findByIdAndPedidoId(albaranId, pedidoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Albarán no encontrado"));
        if ("pedido".equals(datos.resolucion())) {
            if (datos.pedidoReposicionId() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Falta el pedido de reposición");
            }
            pedidoServicio.obtener(usuarioId, proveedorId, datos.pedidoReposicionId());
        }

        for (DiferenciaAlbaran diferencia : albaran.getDiferencias()) {
            if (!datos.diferencias().contains(diferencia.getId())) {
                continue;
            }

            if ("pedido".equals(datos.resolucion())) {
                if (!diferencia.getTipo().equals("falta") && !diferencia.getTipo().equals("cantidad")) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Solo se pueden volver a pedir los productos que faltan");
                }
                diferencia.setPedidoReposicionId(datos.pedidoReposicionId());
            }
            if ("aceptado".equals(datos.resolucion()) && diferencia.getTipo().equals("precio")) {
                productoServicio.cambiarPrecio(usuarioId, proveedorId,
                        diferencia.getProductoId(), diferencia.getPrecioAlbaran());
            }

            diferencia.setResolucion(datos.resolucion());
        }

        Albaran guardado = albaranRepositorio.save(albaran);
        boolean todasResueltas = guardado.getDiferencias().stream()
                .allMatch(d -> d.getResolucion() != null);
        if (todasResueltas) {
            pedidoServicio.cambiarEstado(pedido, "recibido_con_incidencias");
        }

        return guardado;
    }

    @Transactional
    public void eliminar(UUID usuarioId, Integer proveedorId, Integer albaranId) {
        Albaran albaran = albaranRepositorio.findById(albaranId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Albarán no encontrado"));
        Pedido pedido = pedidoServicio.obtener(usuarioId, proveedorId, albaran.getPedidoId());

        albaranRepositorio.delete(albaran);
        albaranRepositorio.flush();

        if (albaranRepositorio.findByPedidoIdOrderByFechaSubidaDesc(pedido.getId()).isEmpty()
                && !"pendiente".equals(pedido.getEstado())) {
            pedidoServicio.cambiarEstado(pedido, "enviado");
        }

        if (albaran.getRutaImagen() != null) {
            for (String ruta : albaran.getRutaImagen().split(",")) {
                try {
                    almacenamientoServicio.borrar(BUCKET_ALBARANES, ruta);
                } catch (ResponseStatusException e) {
                    continue;
                }
            }
        }
    }

    private byte[] validarPagina(ArchivoBase64 pagina) {
        if (!TIPOS_IMAGEN.contains(pagina.tipo())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Las fotos deben ser JPG o PNG");
        }
        byte[] contenido;
        try {
            contenido = Base64.getDecoder().decode(pagina.contenido());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Una de las fotos no es válida");
        }
        if (contenido.length > 5 * 1024 * 1024) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cada foto puede pesar como máximo 5 MB");
        }
        return contenido;
    }

    private List<DiferenciaAlbaran> comparar(List<LineaEsperada> esperadas, List<LineaLeida> leidas) {
        List<DiferenciaAlbaran> diferencias = new ArrayList<>();

        Map<Integer, LineaLeida> leidasPorProducto = new HashMap<>();
        for (LineaLeida leida : leidas) {
            if (leida.productoId() != null) {
                leidasPorProducto.put(leida.productoId(), leida);
            }
        }

        for (LineaEsperada esperada : esperadas) {
            LineaLeida leida = leidasPorProducto.get(esperada.productoId());

            if (leida == null) {
                DiferenciaAlbaran falta = new DiferenciaAlbaran("falta", esperada.productoId(), esperada.nombre());
                falta.setCantidadPedida(esperada.cantidad());
                diferencias.add(falta);
                continue;
            }

            if (leida.cantidad() != null && leida.cantidad().compareTo(esperada.cantidad()) != 0) {
                DiferenciaAlbaran cantidad = new DiferenciaAlbaran("cantidad", esperada.productoId(), esperada.nombre());
                cantidad.setCantidadPedida(esperada.cantidad());
                cantidad.setCantidadRecibida(leida.cantidad());
                diferencias.add(cantidad);
            }

            if (leida.precio() != null && leida.precio().compareTo(esperada.precio()) != 0) {
                DiferenciaAlbaran precio = new DiferenciaAlbaran("precio", esperada.productoId(), esperada.nombre());
                precio.setPrecioPedido(esperada.precio());
                precio.setPrecioAlbaran(leida.precio());
                diferencias.add(precio);
            }
        }

        for (LineaLeida leida : leidas) {
            boolean pedido = leida.productoId() != null
                    && esperadas.stream().anyMatch(e -> e.productoId().equals(leida.productoId()));
            if (!pedido) {
                DiferenciaAlbaran sobra = new DiferenciaAlbaran("sobra", null, leida.descripcion());
                sobra.setCantidadRecibida(leida.cantidad());
                sobra.setPrecioAlbaran(leida.precio());
                diferencias.add(sobra);
            }
        }

        return diferencias;
    }

    private LocalDate convertirFecha(String fecha) {
        if (fecha == null || fecha.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(fecha, DateTimeFormatter.ofPattern("dd/MM/yyyy"));
        } catch (DateTimeParseException e) {
            return null;
        }
    }
}