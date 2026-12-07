package com.tpido.backend.repositorio;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tpido.backend.modelo.HistorialPrecio;

public interface HistorialPrecioRepositorio extends JpaRepository<HistorialPrecio, Integer> {

    List<HistorialPrecio> findByProductoIdOrderByFechaDesc(Integer productoId);
}