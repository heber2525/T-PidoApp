package com.tpido.backend.repositorio;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tpido.backend.modelo.Producto;

public interface ProductoRepositorio extends JpaRepository<Producto, Integer> {

    List<Producto> findByProveedorIdAndActivoTrueOrderByNombreAsc(Integer proveedorId);

    List<Producto> findByProveedorIdAndActivoTrueAndNombreContainingIgnoreCaseOrderByNombreAsc(
            Integer proveedorId, String texto);

    Optional<Producto> findByIdAndProveedorIdAndActivoTrue(Integer id, Integer proveedorId);
}