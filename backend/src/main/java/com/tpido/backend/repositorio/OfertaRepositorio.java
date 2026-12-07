package com.tpido.backend.repositorio;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tpido.backend.modelo.Oferta;

public interface OfertaRepositorio extends JpaRepository<Oferta, Integer> {

    List<Oferta> findByProveedorIdOrderByFechaFinAsc(Integer proveedorId);

    Optional<Oferta> findByIdAndProveedorId(Integer id, Integer proveedorId);
}