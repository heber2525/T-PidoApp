package com.tpido.backend.repositorio;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tpido.backend.modelo.Factura;

public interface FacturaRepositorio extends JpaRepository<Factura, Integer> {

    List<Factura> findByProveedorIdOrderByFechaSubidaDesc(Integer proveedorId);

    List<Factura> findByProveedorIdAndPagadaFalseOrderByFechaSubidaDesc(Integer proveedorId);

    Optional<Factura> findByIdAndProveedorId(Integer id, Integer proveedorId);
}