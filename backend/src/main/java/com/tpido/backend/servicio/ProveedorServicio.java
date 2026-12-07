package com.tpido.backend.servicio;

import java.util.Base64;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.tpido.backend.dto.ArchivoBase64;
import com.tpido.backend.modelo.Proveedor;
import com.tpido.backend.repositorio.ProveedorRepositorio;

@Service
public class ProveedorServicio {

    private static final Set<String> TIPOS_IMAGEN = Set.of("image/jpeg", "image/png", "image/webp");
    private static final String BUCKET_LOGOS = "logos";

    private final ProveedorRepositorio proveedorRepositorio;
    private final EstablecimientoServicio establecimientoServicio;
    private final AlmacenamientoServicio almacenamientoServicio;

    public ProveedorServicio(ProveedorRepositorio proveedorRepositorio,
                             EstablecimientoServicio establecimientoServicio,
                             AlmacenamientoServicio almacenamientoServicio) {
        this.proveedorRepositorio = proveedorRepositorio;
        this.establecimientoServicio = establecimientoServicio;
        this.almacenamientoServicio = almacenamientoServicio;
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

    public Proveedor cambiarLogo(UUID usuarioId, Integer id, ArchivoBase64 archivo) {
        Proveedor proveedor = obtener(usuarioId, id);

        if (!TIPOS_IMAGEN.contains(archivo.tipo())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El logo debe ser una imagen JPG, PNG o WEBP");
        }

        byte[] contenido;
        try {
            contenido = Base64.getDecoder().decode(archivo.contenido());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La imagen no es válida");
        }

        if (contenido.length > 2 * 1024 * 1024) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El logo no puede pesar más de 2 MB");
        }

        String extension = archivo.tipo().substring("image/".length());
        String nuevaRuta = proveedor.getId() + "-" + System.currentTimeMillis() + "." + extension;
        almacenamientoServicio.subir(BUCKET_LOGOS, nuevaRuta, contenido, archivo.tipo());

        String rutaAnterior = proveedor.getRutaLogo();
        proveedor.setRutaLogo(nuevaRuta);
        Proveedor guardado = proveedorRepositorio.save(proveedor);

        if (rutaAnterior != null) {
            almacenamientoServicio.borrar(BUCKET_LOGOS, rutaAnterior);
        }

        return guardado;
    }

    public void eliminar(UUID usuarioId, Integer id) {
        Proveedor proveedor = obtener(usuarioId, id);
        String rutaLogo = proveedor.getRutaLogo();
        proveedorRepositorio.delete(proveedor);

        if (rutaLogo != null) {
            almacenamientoServicio.borrar(BUCKET_LOGOS, rutaLogo);
        }
    }

    private Integer obtenerIdEstablecimiento(UUID usuarioId) {
        return establecimientoServicio.obtenerOCrear(usuarioId).getId();
    }
}