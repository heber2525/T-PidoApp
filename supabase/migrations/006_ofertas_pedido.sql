CREATE TABLE
    ofertas_pedido (
        id SERIAL PRIMARY KEY,
        pedido_id INTEGER NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
        oferta_id INTEGER REFERENCES ofertas (id) ON DELETE SET NULL,
        nombre VARCHAR(100) NOT NULL,
        cantidad DECIMAL(10, 2) NOT NULL,
        precio DECIMAL(10, 2) NOT NULL
    );