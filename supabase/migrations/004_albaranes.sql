CREATE TABLE
    albaranes (
        id SERIAL PRIMARY KEY,
        pedido_id INTEGER NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
        fecha DATE,
        ruta_imagen VARCHAR(255),
        estado VARCHAR(20) DEFAULT 'pendiente',
        fecha_subida TIMESTAMP DEFAULT NOW ()
    );

CREATE TABLE
    diferencias_albaran (
        id SERIAL PRIMARY KEY,
        albaran_id INTEGER NOT NULL REFERENCES albaranes (id) ON DELETE CASCADE,
        producto_id INTEGER REFERENCES productos (id),
        descripcion VARCHAR(200),
        cantidad_pedida DECIMAL(10, 2),
        cantidad_recibida DECIMAL(10, 2),
        tipo VARCHAR(20) NOT NULL
    );