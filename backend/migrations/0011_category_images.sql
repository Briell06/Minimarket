-- Imagen publica de cada categoria (URL o ruta estatica del frontend).
ALTER TABLE categories
    ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';

UPDATE categories
SET image_url = CASE slug
    WHEN 'frutas-y-verduras' THEN '/media/categories/frutas-y-verduras.webp'
    WHEN 'panaderia' THEN '/media/categories/panaderia.webp'
    WHEN 'despensa' THEN '/media/categories/despensa.webp'
    WHEN 'lacteos' THEN '/media/categories/lacteos.webp'
    WHEN 'bebidas' THEN '/media/categories/bebidas.webp'
    WHEN 'limpieza-hogar' THEN '/media/categories/limpieza-hogar.webp'
    ELSE image_url
END
WHERE image_url = '';
