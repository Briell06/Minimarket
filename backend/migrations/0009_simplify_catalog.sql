-- Limpieza del catalogo: fuera variantes, sesiones, premium y usuarios.
--
-- Esta migracion es destructiva a proposito. Primero vacia `products` (las FK en
-- cascada se llevan variantes, fotos y fichas premium) y despues elimina las
-- tablas y columnas que dejan de formar parte del dominio:
--   - product_premium: la serie premium desaparece por completo.
--   - product_variants: los productos pasan a venderse sin talla/color.
--   - catalog_sessions: se sustituyen por `categories`.
--   - users: Clerk gestiona las identidades; el backend no guarda usuarios.
--
-- Los pedidos se conservan. Solo se quitan las columnas de variante de
-- `order_items`; el nombre, precio, cantidad y totales siguen intactos.
--
-- `categories` se crea vacia y los productos quedan sin categoria (NULL) hasta
-- que se ejecute el seed o se asignen desde el panel.

DELETE FROM products;

DROP TABLE IF EXISTS product_premium;

ALTER TABLE products
    DROP COLUMN IF EXISTS is_premium,
    DROP COLUMN IF EXISTS premium_rank;

ALTER TABLE product_images
    DROP COLUMN IF EXISTS variant_id;

DROP TABLE IF EXISTS product_variants;

ALTER TABLE order_items
    DROP COLUMN IF EXISTS variant_id,
    DROP COLUMN IF EXISTS size_snapshot,
    DROP COLUMN IF EXISTS color_snapshot;

ALTER TABLE products
    DROP COLUMN IF EXISTS session_id;

DROP TABLE IF EXISTS catalog_sessions;

DROP TABLE IF EXISTS users;

CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    sort_order BIGINT NOT NULL DEFAULT 0,
    visible BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_categories_order ON categories(visible, sort_order, name);

ALTER TABLE products
    ADD COLUMN IF NOT EXISTS category_id TEXT REFERENCES categories(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
