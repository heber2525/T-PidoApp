CREATE TABLE
    ofertas (
        id SERIAL PRIMARY KEY,
        proveedor_id INTEGER NOT NULL REFERENCES proveedores (id) ON DELETE CASCADE,
        nombre VARCHAR(100) NOT NULL,
        descripcion TEXT,
        precio_paquete DECIMAL(10, 2) NOT NULL,
        fecha_inicio DATE NOT NULL,
        fecha_fin DATE NOT NULL,
        condiciones TEXT
    );

CREATE TABLE
    productos_oferta (
        id SERIAL PRIMARY KEY,
        oferta_id INTEGER NOT NULL REFERENCES ofertas (id) ON DELETE CASCADE,
        producto_id INTEGER NOT NULL REFERENCES productos (id),
        cantidad DECIMAL(10, 2) NOT NULL
    );