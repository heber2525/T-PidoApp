package com.tpido.backend.repositorio;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tpido.backend.modelo.Establecimiento;

public interface EstablecimientoRepositorio extends JpaRepository<Establecimiento, Integer> {

    Optional<Establecimiento> findByUsuarioId(UUID usuarioId);
}