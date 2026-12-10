package com.tpido.backend.servicio;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Base64;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.tpido.backend.dto.ArchivoBase64;
import com.tpido.backend.dto.BorradorFactura;
import com.tpido.backend.dto.NuevaFactura;
import com.tpido.backend.modelo.Albaran;
import com.tpido.backend.modelo.Factura;
import com.tpido.backend.repositorio.AlbaranRepositorio;
import com.tpido.backend.repositorio.FacturaRepositorio;
import com.tpido.backend.repositorio.PedidoRepositorio;
import com.tpido.backend.servicio.IaServicio.LecturaFactura;

@Service
public class FacturaServicio {

    private static final String BUCKET_FACTURAS = "facturas";
    private static final Set<String> TIPOS_ARCHIVO = Set.of("image/jpeg", "image/png", "application/pdf");

    private final FacturaRepositorio facturaRepositorio;
    private final AlbaranRepositorio albaranRepositorio;
    private final PedidoRepositorio pedidoRepositorio;
    private final ProveedorServicio proveedorServicio;
    private final IaServicio iaServicio;
    private final AlmacenamientoServicio almacenamientoServicio;

    public FacturaServicio(FacturaRepositorio facturaRepositorio,
                           AlbaranRepositorio albaranRepositorio,
                           PedidoRepositorio pedidoRepositorio,
                           ProveedorServicio proveedorServicio,
                           IaServicio iaServicio,
                           AlmacenamientoServicio almacenamientoServicio) {
        this.facturaRepositorio = facturaRepositorio;
        this.albaranRepositorio = albaranRepositorio;
        this.pedidoRepositorio = pedidoRepositorio;
        this.proveedorServicio = proveedorServicio;
        this.iaServicio = iaServicio;
        this.almacenamientoServicio = almacenamientoServicio;
    }

    public List<Factura> listar(UUID usuarioId, Integer proveedorId, boolean soloPendientes) {
        proveedorServicio.obtener(usuarioId, proveedorId);
        List<Factura> facturas = soloPendientes
                ? facturaRepositorio.findByProveedorIdAndPagadaFalseOrderByFechaSubidaDesc(proveedorId)
                : facturaRepositorio.findByProveedorIdOrderByFechaSubidaDesc(proveedorId);
        facturas.forEach(this::completar);
        return facturas;
    }

    public List<Albaran> albaranes(UUID usuarioId, Integer proveedorId) {
        proveedorServicio.obtener(usuarioId, proveedorId);
        return albaranRepositorio.buscarPorProveedor(proveedorId);
    }

    public BorradorFactura leer(UUID usuarioId, Integer proveedorId, ArchivoBase64 archivo) {
        proveedorServicio.obtener(usuarioId, proveedorId);

        if (!TIPOS_ARCHIVO.contains(archivo.tipo())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La factura debe ser JPG, PNG o PDF");
        }
        byte[] contenido;
        try {
            contenido = Base64.getDecoder().decode(archivo.contenido());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El archivo no es válido");
        }
        if (contenido.length > 10 * 1024 * 1024) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La factura no puede pesar más de 10 MB");
        }

        String extension = archivo.tipo().equals("application/pdf") ? "pdf" : archivo.tipo().substring("image/".length());
        String ruta = proveedorId + "-" + System.currentTimeMillis() + "." + extension;
        almacenamientoServicio.subir(BUCKET_FACTURAS, ruta, contenido, archivo.tipo());

        LecturaFactura lectura;
        try {
            lectura = iaServicio.leerFactura(archivo);
        } catch (ResponseStatusException e) {
            return new BorradorFactura(ruta, archivo.tipo(), null, null, null, null, null, false);
        }

        Integer albaranId = null;
        if (lectura.numeroAlbaran() != null) {
            String buscado = normalizar(lectura.numeroAlbaran());
            for (Albaran albaran : albaranRepositorio.buscarPorProveedor(proveedorId)) {
                if (albaran.getNumero() != null && normalizar(albaran.getNumero()).equals(buscado)) {
                    albaranId = albaran.getId();
                    break;
                }
            }
        }

        return new BorradorFactura(ruta, archivo.tipo(), lectura.numero(), lectura.fecha(),
                lectura.baseImponible(), lectura.total(), albaranId, true);
    }

    public Factura crear(UUID usuarioId, Integer proveedorId, NuevaFactura datos) {
        proveedorServicio.obtener(usuarioId, proveedorId);

        if (!datos.rutaArchivo().startsWith(proveedorId + "-")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Archivo no válido");
        }
        if (datos.albaranId() != null) {
            comprobarAlbaran(proveedorId, datos.albaranId());
        }

        Factura factura = new Factura();
        factura.setProveedorId(proveedorId);
        factura.setRutaArchivo(datos.rutaArchivo());
        factura.setTipoArchivo(datos.tipoArchivo());
        factura.setNumero(datos.numero());
        factura.setFecha(datos.fecha());
        factura.setBaseImponible(datos.baseImponible());
        factura.setTotal(datos.total());
        factura.setAlbaranId(datos.albaranId());
        factura.setPagada(false);

        Factura guardada = facturaRepositorio.save(factura);
        completar(guardada);
        return guardada;
    }

    public Factura cambiarPagada(UUID usuarioId, Integer proveedorId, Integer id, boolean pagada) {
        Factura factura = obtener(usuarioId, proveedorId, id);
        factura.setPagada(pagada);
        Factura guardada = facturaRepositorio.save(factura);
        completar(guardada);
        return guardada;
    }

    public String urlArchivo(UUID usuarioId, Integer proveedorId, Integer id) {
        Factura factura = obtener(usuarioId, proveedorId, id);
        return almacenamientoServicio.crearUrlFirmada(BUCKET_FACTURAS, factura.getRutaArchivo(), 600);
    }

    public void eliminar(UUID usuarioId, Integer proveedorId, Integer id) {
        Factura factura = obtener(usuarioId, proveedorId, id);
        facturaRepositorio.delete(factura);
        almacenamientoServicio.borrar(BUCKET_FACTURAS, factura.getRutaArchivo());
    }

    private Factura obtener(UUID usuarioId, Integer proveedorId, Integer id) {
        proveedorServicio.obtener(usuarioId, proveedorId);
        return facturaRepositorio.findByIdAndProveedorId(id, proveedorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Factura no encontrada"));
    }

    private void comprobarAlbaran(Integer proveedorId, Integer albaranId) {
        boolean esDelProveedor = albaranRepositorio.buscarPorProveedor(proveedorId).stream()
                .anyMatch(a -> a.getId().equals(albaranId));
        if (!esDelProveedor) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El albarán no es de este proveedor");
        }
    }

    private void completar(Factura factura) {
        if (factura.getAlbaranId() == null) {
            return;
        }
        albaranRepositorio.findById(factura.getAlbaranId()).ifPresent(albaran -> {
            factura.setNumeroAlbaran(albaran.getNumero());
            pedidoRepositorio.findById(albaran.getPedidoId())
                    .ifPresent(pedido -> factura.setTotalPedido(pedido.getTotal()));
        });
    }

    private String normalizar(String texto) {
        return texto.replaceAll("[\\s-]", "").toUpperCase();
    }

    public static LocalDate convertirFecha(String fecha) {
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