package com.tpido.backend.repositorio;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tpido.backend.modelo.Proveedor;

public interface ProveedorRepositorio extends JpaRepository<Proveedor, Integer> {

    List<Proveedor> findByEstablecimientoIdOrderByNombreComercialAsc(Integer establecimientoId);

    List<Proveedor> findByEstablecimientoIdAndNombreComercialContainingIgnoreCaseOrderByNombreComercialAsc(
            Integer establecimientoId, String texto);

    Optional<Proveedor> findByIdAndEstablecimientoId(Integer id, Integer establecimientoId);
}