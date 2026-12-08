package com.tpido.backend.modelo;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "diferencias_albaran")
public class DiferenciaAlbaran {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "producto_id")
    private Integer productoId;

    private String descripcion;

    @Column(name = "cantidad_pedida")
    private BigDecimal cantidadPedida;

    @Column(name = "cantidad_recibida")
    private BigDecimal cantidadRecibida;

    @Column(name = "precio_pedido")
    private BigDecimal precioPedido;

    @Column(name = "precio_albaran")
    private BigDecimal precioAlbaran;

    @Column(nullable = false)
    private String tipo;

    private String resolucion;

    @Column(name = "pedido_reposicion_id")
    private Integer pedidoReposicionId;

    public DiferenciaAlbaran() {
    }

    public DiferenciaAlbaran(String tipo, Integer productoId, String descripcion) {
        this.tipo = tipo;
        this.productoId = productoId;
        this.descripcion = descripcion;
    }

    public Integer getId() {
        return id;
    }

    public Integer getProductoId() {
        return productoId;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public BigDecimal getCantidadPedida() {
        return cantidadPedida;
    }

    public void setCantidadPedida(BigDecimal cantidadPedida) {
        this.cantidadPedida = cantidadPedida;
    }

    public BigDecimal getCantidadRecibida() {
        return cantidadRecibida;
    }

    public void setCantidadRecibida(BigDecimal cantidadRecibida) {
        this.cantidadRecibida = cantidadRecibida;
    }

    public BigDecimal getPrecioPedido() {
        return precioPedido;
    }

    public void setPrecioPedido(BigDecimal precioPedido) {
        this.precioPedido = precioPedido;
    }

    public BigDecimal getPrecioAlbaran() {
        return precioAlbaran;
    }

    public void setPrecioAlbaran(BigDecimal precioAlbaran) {
        this.precioAlbaran = precioAlbaran;
    }

    public String getTipo() {
        return tipo;
    }
    public String getResolucion() {
        return resolucion;
    }

    public void setResolucion(String resolucion) {
        this.resolucion = resolucion;
    }

    public Integer getPedidoReposicionId() {
        return pedidoReposicionId;
    }

    public void setPedidoReposicionId(Integer pedidoReposicionId) {
        this.pedidoReposicionId = pedidoReposicionId;
    }
}