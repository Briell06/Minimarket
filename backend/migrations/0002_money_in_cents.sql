-- El dinero pasa de coma flotante a enteros en centimos.
--
-- Motivo: 3 x 0.10 en DOUBLE PRECISION da 0.30000000000000004, y ese numero se guardaba en el
-- pedido y se quedaba ahi. Con enteros la suma es exacta siempre.

ALTER TABLE products ADD COLUMN base_price_cents BIGINT NOT NULL DEFAULT 0;
UPDATE products SET base_price_cents = CAST(ROUND(base_price * 100.0) AS BIGINT);
ALTER TABLE products DROP COLUMN base_price;

ALTER TABLE product_variants ADD COLUMN price_override_cents BIGINT;
UPDATE product_variants SET price_override_cents = CAST(ROUND(price_override * 100.0) AS BIGINT) WHERE price_override IS NOT NULL;
ALTER TABLE product_variants DROP COLUMN price_override;

ALTER TABLE orders ADD COLUMN total_cents BIGINT NOT NULL DEFAULT 0;
UPDATE orders SET total_cents = CAST(ROUND(total * 100.0) AS BIGINT);
ALTER TABLE orders DROP COLUMN total;

ALTER TABLE order_items ADD COLUMN unit_price_cents BIGINT NOT NULL DEFAULT 0;
UPDATE order_items SET unit_price_cents = CAST(ROUND(unit_price * 100.0) AS BIGINT);
ALTER TABLE order_items ADD COLUMN line_total_cents BIGINT NOT NULL DEFAULT 0;
UPDATE order_items SET line_total_cents = CAST(ROUND(line_total * 100.0) AS BIGINT);
ALTER TABLE order_items DROP COLUMN unit_price;
ALTER TABLE order_items DROP COLUMN line_total;
