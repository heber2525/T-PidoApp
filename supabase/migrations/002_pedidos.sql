CREATE TABLE
    pedidos (
        id SERIAL PRIMARY KEY,
        proveedor_id INTEGER NOT NULL REFERENCES proveedores (id) ON DELETE CASCADE,
        fecha TIMESTAMP DEFAULT NOW (),
        estado VARCHAR(20) DEFAULT 'enviado',
        total DECIMAL(10, 2),
        observaciones TEXT
    );

CREATE TABLE
    detalles_pedido (
        id SERIAL PRIMARY KEY,
        pedido_id INTEGER NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
        producto_id INTEGER NOT NULL REFERENCES productos (id),
        cantidad DECIMAL(10, 2) NOT NULL,
        precio DECIMAL(10, 2) NOT NULL
    );