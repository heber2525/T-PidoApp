package com.tpido.backend.repositorio;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tpido.backend.modelo.Pedido;

public interface PedidoRepositorio extends JpaRepository<Pedido, Integer> {

    List<Pedido> findByProveedorIdOrderByFechaDesc(Integer proveedorId);

    Optional<Pedido> findByIdAndProveedorId(Integer id, Integer proveedorId);
}