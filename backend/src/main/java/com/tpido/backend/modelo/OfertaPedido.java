package com.tpido.backend.modelo;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "ofertas_pedido")
public class OfertaPedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "oferta_id")
    private Integer ofertaId;

    @Column(nullable = false)
    private String nombre;

    @Column(nullable = false)
    private BigDecimal cantidad;

    @Column(nullable = false)
    private BigDecimal precio;

    public OfertaPedido() {
    }

    public OfertaPedido(Integer ofertaId, String nombre, BigDecimal cantidad, BigDecimal precio) {
        this.ofertaId = ofertaId;
        this.nombre = nombre;
        this.cantidad = cantidad;
        this.precio = precio;
    }

    public Integer getId() {
        return id;
    }

    public Integer getOfertaId() {
        return ofertaId;
    }

    public String getNombre() {
        return nombre;
    }

    public BigDecimal getCantidad() {
        return cantidad;
    }

    public BigDecimal getPrecio() {
        return precio;
    }

    public BigDecimal getSubtotal() {
        return precio.multiply(cantidad);
    }
}