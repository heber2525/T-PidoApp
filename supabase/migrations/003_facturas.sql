CREATE TABLE
    facturas (
        id SERIAL PRIMARY KEY,
        proveedor_id INTEGER NOT NULL REFERENCES proveedores (id) ON DELETE CASCADE,
        numero VARCHAR(50),
        fecha DATE,
        total DECIMAL(10, 2),
        ruta_archivo VARCHAR(255),
        pagada BOOLEAN DEFAULT FALSE,
        fecha_subida TIMESTAMP DEFAULT NOW ()
    );

CREATE TABLE
    detalles_factura (
        id SERIAL PRIMARY KEY,
        factura_id INTEGER NOT NULL REFERENCES facturas (id) ON DELETE CASCADE,
        producto_id INTEGER REFERENCES productos (id),
        descripcion VARCHAR(200) NOT NULL,
        cantidad DECIMAL(10, 2),
        precio DECIMAL(10, 2)
    );

CREATE TABLE
    historial_precios (
        id SERIAL PRIMARY KEY,
        producto_id INTEGER NOT NULL REFERENCES productos (id) ON DELETE CASCADE,
        precio_anterior DECIMAL(10, 2) NOT NULL,
        precio_nuevo DECIMAL(10, 2) NOT NULL,
        factura_id INTEGER REFERENCES facturas (id) ON DELETE SET NULL,
        fecha TIMESTAMP DEFAULT NOW ()
    );