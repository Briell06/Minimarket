-- Precio original (antes de descuento) en centimos.
--
-- `original_price_cents` es nullable: NULL significa "sin descuento".
-- Cuando tiene valor, debe ser >= base_price_cents (el precio de venta).
-- El frontend lo usa para mostrar el precio tachado y el porcentaje de descuento.

ALTER TABLE products ADD COLUMN original_price_cents INTEGER;

CREATE INDEX IF NOT EXISTS idx_products_discount ON products(original_price_cents) WHERE original_price_cents IS NOT NULL;
