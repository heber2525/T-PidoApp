package com.tpido.backend.repositorio;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.tpido.backend.modelo.Albaran;

public interface AlbaranRepositorio extends JpaRepository<Albaran, Integer> {

    List<Albaran> findByPedidoIdOrderByFechaSubidaDesc(Integer pedidoId);

    Optional<Albaran> findByIdAndPedidoId(Integer id, Integer pedidoId);

    @Query("select a from Albaran a where a.pedidoId in "
            + "(select p.id from Pedido p where p.proveedorId = :proveedorId) "
            + "order by a.fechaSubida desc")
    List<Albaran> buscarPorProveedor(@Param("proveedorId") Integer proveedorId);
}