ALTER TABLE albaranes
ADD COLUMN numero VARCHAR(50);

ALTER TABLE diferencias_albaran
ADD COLUMN precio_pedido DECIMAL(10, 2),
ADD COLUMN precio_albaran DECIMAL(10, 2);