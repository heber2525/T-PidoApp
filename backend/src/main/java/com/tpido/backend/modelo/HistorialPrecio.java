package com.tpido.backend.modelo;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "historial_precios")
public class HistorialPrecio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "producto_id", nullable = false)
    private Integer productoId;

    @Column(name = "precio_anterior", nullable = false)
    private BigDecimal precioAnterior;

    @Column(name = "precio_nuevo", nullable = false)
    private BigDecimal precioNuevo;

    @Column(name = "factura_id")
    private Integer facturaId;

    @Column(insertable = false, updatable = false)
    private LocalDateTime fecha;

    public HistorialPrecio() {
    }

    public HistorialPrecio(Integer productoId, BigDecimal precioAnterior, BigDecimal precioNuevo) {
        this.productoId = productoId;
        this.precioAnterior = precioAnterior;
        this.precioNuevo = precioNuevo;
    }

    public Integer getId() {
        return id;
    }

    public Integer getProductoId() {
        return productoId;
    }

    public BigDecimal getPrecioAnterior() {
        return precioAnterior;
    }

    public BigDecimal getPrecioNuevo() {
        return precioNuevo;
    }

    public Integer getFacturaId() {
        return facturaId;
    }

    public void setFacturaId(Integer facturaId) {
        this.facturaId = facturaId;
    }

    public LocalDateTime getFecha() {
        return fecha;
    }
}