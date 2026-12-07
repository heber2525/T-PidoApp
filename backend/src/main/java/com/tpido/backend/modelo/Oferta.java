package com.tpido.backend.modelo;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "ofertas")
public class Oferta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @JsonIgnore
    @Column(name = "proveedor_id", nullable = false)
    private Integer proveedorId;

    @Column(nullable = false)
    private String nombre;

    private String descripcion;

    @Column(name = "precio_paquete", nullable = false)
    private BigDecimal precioPaquete;

    @Column(name = "fecha_inicio", nullable = false)
    private LocalDate fechaInicio;

    @Column(name = "fecha_fin", nullable = false)
    private LocalDate fechaFin;

    private String condiciones;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JoinColumn(name = "oferta_id", nullable = false)
    private List<ProductoOferta> productos = new ArrayList<>();

    public BigDecimal getPrecioSeparado() {
        BigDecimal suma = BigDecimal.ZERO;
        for (ProductoOferta linea : productos) {
            suma = suma.add(linea.getPrecioSeparado());
        }
        return suma.setScale(2, RoundingMode.HALF_UP);
    }

    public BigDecimal getAhorro() {
        return getPrecioSeparado().subtract(precioPaquete);
    }

    public BigDecimal getPorcentajeAhorro() {
        BigDecimal separado = getPrecioSeparado();
        if (separado.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }
        return getAhorro().multiply(BigDecimal.valueOf(100)).divide(separado, 0, RoundingMode.HALF_UP);
    }

    public String getEstado() {
        LocalDate hoy = LocalDate.now();
        if (hoy.isBefore(fechaInicio)) {
            return "programada";
        }
        if (hoy.isAfter(fechaFin)) {
            return "caducada";
        }
        if (ChronoUnit.DAYS.between(hoy, fechaFin) <= 3) {
            return "termina_pronto";
        }
        return "activa";
    }

    public long getDiasRestantes() {
        return ChronoUnit.DAYS.between(LocalDate.now(), fechaFin);
    }

    public Integer getId() {
        return id;
    }

    public Integer getProveedorId() {
        return proveedorId;
    }

    public void setProveedorId(Integer proveedorId) {
        this.proveedorId = proveedorId;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public BigDecimal getPrecioPaquete() {
        return precioPaquete;
    }

    public void setPrecioPaquete(BigDecimal precioPaquete) {
        this.precioPaquete = precioPaquete;
    }

    public LocalDate getFechaInicio() {
        return fechaInicio;
    }

    public void setFechaInicio(LocalDate fechaInicio) {
        this.fechaInicio = fechaInicio;
    }

    public LocalDate getFechaFin() {
        return fechaFin;
    }

    public void setFechaFin(LocalDate fechaFin) {
        this.fechaFin = fechaFin;
    }

    public String getCondiciones() {
        return condiciones;
    }

    public void setCondiciones(String condiciones) {
        this.condiciones = condiciones;
    }

    public List<ProductoOferta> getProductos() {
        return productos;
    }

    public void cambiarProductos(List<ProductoOferta> nuevos) {
        productos.clear();
        productos.addAll(nuevos);
    }
}