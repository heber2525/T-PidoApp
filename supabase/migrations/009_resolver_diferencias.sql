ALTER TABLE pedidos
ALTER COLUMN estado TYPE VARCHAR(30);

ALTER TABLE diferencias_albaran
ADD COLUMN resolucion VARCHAR(20),
ADD COLUMN pedido_reposicion_id INTEGER REFERENCES pedidos (id) ON DELETE SET NULL;