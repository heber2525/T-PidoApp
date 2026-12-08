package com.tpido.backend.repositorio;

import java.util.Optional;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tpido.backend.modelo.Albaran;

public interface AlbaranRepositorio extends JpaRepository<Albaran, Integer> {

    List<Albaran> findByPedidoIdOrderByFechaSubidaDesc(Integer pedidoId);
    Optional<Albaran> findByIdAndPedidoId(Integer id, Integer pedidoId);
}