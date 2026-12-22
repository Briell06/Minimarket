-- Datos de prueba para desarrollo local (Boommarket): 6 categorias, 50 productos y 2 pedidos.
-- Requiere las migraciones 0001-0009 aplicadas.
-- Uso: psql "$DATABASE_URL" -f deploy/seed-dummy-data.sql
--
-- Es idempotente: se puede ejecutar varias veces sin duplicar filas.
-- Las fotos demo se empaquetan en la imagen del backend (backend/seed-images) y se
-- copian a UPLOADS_DIR; deploy/seed-images.py queda como opcional para reemplazarlas.
-- No inserta variantes, productos premium ni usuarios.

BEGIN;

INSERT INTO categories (id, slug, name, description, image_url, sort_order, visible, created_at, updated_at) VALUES
  ('cat-frutas-verduras', 'frutas-y-verduras', 'Frutas y verduras', 'Frutas y verduras frescas para tu mesa.', '/media/categories/frutas-y-verduras.webp', 1, TRUE, '2026-12-01T09:00:00+00:00', '2026-12-01T09:00:00+00:00'),
  ('cat-panaderia', 'panaderia', 'Panadería', 'Panes y horneados para tu mesa.', '/media/categories/panaderia.webp', 2, TRUE, '2026-12-01T09:05:00+00:00', '2026-12-01T09:05:00+00:00'),
  ('cat-despensa', 'despensa', 'Despensa', 'Aceites, granos y básicos para tu cocina.', '/media/categories/despensa.webp', 3, TRUE, '2026-12-01T09:10:00+00:00', '2026-12-01T09:10:00+00:00'),
  ('cat-lacteos', 'lacteos', 'Lácteos y huevos', 'Leche, quesos, yogures y huevos frescos.', '/media/categories/lacteos.webp', 4, TRUE, '2026-12-01T09:15:00+00:00', '2026-12-01T09:15:00+00:00'),
  ('cat-bebidas', 'bebidas', 'Bebidas', 'Agua, zumos, cafés e infusiones.', '/media/categories/bebidas.webp', 5, TRUE, '2026-12-01T09:20:00+00:00', '2026-12-01T09:20:00+00:00'),
  ('cat-limpieza', 'limpieza-hogar', 'Limpieza y hogar', 'Productos para el cuidado de tu casa.', '/media/categories/limpieza-hogar.webp', 6, TRUE, '2026-12-01T09:25:00+00:00', '2026-12-01T09:25:00+00:00')
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (id, slug, name, description, base_price_cents, original_price_cents, published, category_id, created_at, updated_at) VALUES
  ('prod-0001', 'manzanas-rojas-1-kg', 'Manzanas Rojas 1 kg', 'Manzanas rojas crujientes y dulces, ideales para toda la familia.', 249, 299, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0002', 'platanos-canarios-1-kg', 'Plátanos Canarios 1 kg', 'Plátanos maduros de cultivo canario.', 189, NULL, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0003', 'tomates-rama-1-kg', 'Tomates Rama 1 kg', 'Tomates frescos recogidos con su rama.', 279, 329, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0004', 'lechuga-romana', 'Lechuga Romana', 'Lechuga romana fresca y crujiente.', 149, NULL, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0005', 'zanahorias-1-kg', 'Zanahorias 1 kg', 'Zanahorias dulces y tiernas.', 129, NULL, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0006', 'aguacates-hass-2-uds', 'Aguacates Hass 2 uds', 'Aguacates Hass en su punto de maduración.', 399, NULL, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0007', 'fresas-500-g', 'Fresas 500 g', 'Fresas dulces y aromáticas de temporada.', 349, 399, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0008', 'limones-1-kg', 'Limones 1 kg', 'Limones jugosos para cocinar y acompañar.', 199, NULL, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),

  ('prod-0009', 'pan-de-masa-madre', 'Pan de Masa Madre', 'Hogaza de masa madre con corteza crujiente y miga alveolada.', 429, NULL, TRUE, 'cat-panaderia', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0010', 'hogaza-de-centeno', 'Hogaza de Centeno', 'Pan de centeno denso y aromático.', 379, NULL, TRUE, 'cat-panaderia', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0011', 'baguette-artesanal', 'Baguette Artesanal', 'Baguette de corteza fina horneada cada día.', 129, NULL, TRUE, 'cat-panaderia', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0012', 'croissants-de-mantequilla-4-uds', 'Croissants de Mantequilla 4 uds', 'Croissants hojaldrados elaborados con mantequilla.', 349, 399, TRUE, 'cat-panaderia', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0013', 'pan-integral-de-semillas', 'Pan Integral de Semillas', 'Pan integral con sésamo, girasol y calabaza.', 319, NULL, TRUE, 'cat-panaderia', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0014', 'brioche-trenzado', 'Brioche Trenzado', 'Brioche tierno y ligeramente dulce.', 449, NULL, TRUE, 'cat-panaderia', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),

  ('prod-0015', 'aceite-de-oliva-virgen-extra-1-l', 'Aceite de Oliva Virgen Extra 1 L', 'Aceite de oliva virgen extra de primera prensada en frío.', 1099, 1299, TRUE, 'cat-despensa', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0016', 'arroz-basmati-1-kg', 'Arroz Basmati 1 kg', 'Arroz basmati de grano largo y aroma suave.', 349, NULL, TRUE, 'cat-despensa', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0017', 'pasta-integral-500-g', 'Pasta Integral 500 g', 'Pasta integral de sémola de trigo duro.', 179, NULL, TRUE, 'cat-despensa', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0018', 'lentejas-pardinas-1-kg', 'Lentejas Pardinas 1 kg', 'Lentejas pardinas secas de cocción uniforme.', 269, NULL, TRUE, 'cat-despensa', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0019', 'garbanzos-cocidos-400-g', 'Garbanzos Cocidos 400 g', 'Garbanzos cocidos listos para ensaladas y guisos.', 159, NULL, TRUE, 'cat-despensa', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0020', 'tomate-triturado-700-g', 'Tomate Triturado 700 g', 'Tomate triturado natural sin azúcares añadidos.', 149, 179, TRUE, 'cat-despensa', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0021', 'cafe-molido-natural-250-g', 'Café Molido Natural 250 g', 'Café molido de tueste natural y aroma intenso.', 499, NULL, TRUE, 'cat-despensa', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0022', 'miel-de-flores-500-g', 'Miel de Flores 500 g', 'Miel de flores 100 % natural.', 649, 749, TRUE, 'cat-despensa', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),

  ('prod-0023', 'leche-entera-1-l', 'Leche Entera 1 L', 'Leche entera fresca de producción local.', 115, NULL, TRUE, 'cat-lacteos', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0024', 'yogur-natural-4x125-g', 'Yogur Natural 4x125 g', 'Yogur natural cremoso sin azúcares añadidos.', 229, NULL, TRUE, 'cat-lacteos', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0025', 'queso-manchego-curado-250-g', 'Queso Manchego Curado 250 g', 'Queso manchego curado con curación mínima de 6 meses.', 699, 799, TRUE, 'cat-lacteos', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0026', 'huevos-camperos-docena', 'Huevos Camperos Docena', 'Huevos camperos de gallinas criadas en libertad.', 329, NULL, TRUE, 'cat-lacteos', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0027', 'mantequilla-sin-sal-250-g', 'Mantequilla sin Sal 250 g', 'Mantequilla cremosa elaborada con nata fresca.', 289, NULL, TRUE, 'cat-lacteos', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0028', 'queso-fresco-400-g', 'Queso Fresco 400 g', 'Queso fresco suave y ligeramente ácido.', 449, NULL, TRUE, 'cat-lacteos', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),

  ('prod-0029', 'agua-mineral-1-5-l', 'Agua Mineral 1.5 L', 'Agua mineral natural de manantial.', 69, NULL, TRUE, 'cat-bebidas', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0030', 'zumo-de-naranja-1-l', 'Zumo de Naranja 1 L', 'Zumo de naranja exprimido, sin azúcares añadidos.', 219, 249, TRUE, 'cat-bebidas', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0031', 'te-verde-20-bolsitas', 'Té Verde 20 Bolsitas', 'Té verde suave en bolsitas infusionables.', 259, NULL, TRUE, 'cat-bebidas', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0032', 'infusion-de-manzanilla-20-bolsitas', 'Infusión de Manzanilla 20 Bolsitas', 'Manzanilla relajante en bolsitas infusionables.', 229, NULL, TRUE, 'cat-bebidas', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0033', 'refresco-de-cola-2-l', 'Refresco de Cola 2 L', 'Refresco de cola en botella de 2 litros.', 199, NULL, TRUE, 'cat-bebidas', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0034', 'cerveza-artesanal-33-cl', 'Cerveza Artesanal 33 cl', 'Cerveza artesanal de estilo lager.', 189, NULL, TRUE, 'cat-bebidas', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),

  ('prod-0035', 'detergente-ropa-30-lavados', 'Detergente Ropa 30 Lavados', 'Detergente líquido para ropa blanca y de color.', 799, 949, TRUE, 'cat-limpieza', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0036', 'lavavajillas-liquido-1-l', 'Lavavajillas Líquido 1 L', 'Lavavajillas concentrado con aroma a limón.', 249, NULL, TRUE, 'cat-limpieza', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0037', 'papel-higienico-12-rollos', 'Papel Higiénico 12 Rollos', 'Papel higiénico de doble capa y alta suavidad.', 599, 699, TRUE, 'cat-limpieza', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0038', 'bolsas-basura-30-l-20-uds', 'Bolsas Basura 30 L 20 uds', 'Bolsas de basura resistentes con cierre fácil.', 179, NULL, TRUE, 'cat-limpieza', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0039', 'limpiador-multiusos-750-ml', 'Limpiador Multiusos 750 ml', 'Limpiador multiusos para todas las superficies lavables.', 219, NULL, TRUE, 'cat-limpieza', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0040', 'esponjas-de-cocina-3-uds', 'Esponjas de Cocina 3 uds', 'Esponjas de doble cara para una limpieza eficaz.', 149, NULL, TRUE, 'cat-limpieza', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0041', 'naranjas-1-kg', 'Naranjas 1 kg', 'Naranjas dulces y jugosas de Valencia.', 229, NULL, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0042', 'uvas-500-g', 'Uvas 500 g', 'Uvas verdes sin semillas, crujientes y dulces.', 299, 349, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0043', 'patatas-1-kg', 'Patatas 1 kg', 'Patatas frescas de cocción versátil.', 159, NULL, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0044', 'cebollas-1-kg', 'Cebollas 1 kg', 'Cebollas dulces y jugosas.', 149, NULL, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0045', 'pimientos-500-g', 'Pimientos 500 g', 'Pimientos de colores frescos y crujientes.', 249, NULL, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0046', 'pepinos-1-kg', 'Pepinos 1 kg', 'Pepinos frescos y refrescantes.', 169, NULL, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0047', 'brocoli-1-ud', 'Brócoli 1 ud', 'Brócoli fresco con flores verdes y tiernas.', 199, 239, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0048', 'queso-azul-200-g', 'Queso Azul 200 g', 'Queso azul cremoso de sabor intenso.', 529, NULL, TRUE, 'cat-lacteos', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0049', 'espinacas-400-g', 'Espinacas 400 g', 'Espinacas frescas lavadas y listas para cocinar.', 189, NULL, TRUE, 'cat-frutas-verduras', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('prod-0050', 'te-negro-20-bolsitas', 'Té Negro 20 Bolsitas', 'Té negro de hojas seleccionadas en bolsitas infusionables.', 249, 279, TRUE, 'cat-bebidas', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00')
ON CONFLICT (id) DO NOTHING;

-- Fotos demo empaquetadas en backend/seed-images (claves deterministas).
INSERT INTO product_images (id, product_id, blob_key, content_type, size_bytes, sort_order, alt_text)
SELECT v.id, v.product_id, v.blob_key, v.content_type, v.size_bytes, v.sort_order, v.alt_text
FROM (VALUES
  ('seed-img-0001', 'prod-0001', 'seed-0001.webp', 'image/webp', 69590, 0, 'Manzanas rojas'),
  ('seed-img-0002', 'prod-0002', 'seed-0002.webp', 'image/webp', 18138, 0, 'Platanos'),
  ('seed-img-0003', 'prod-0003', 'seed-0003.webp', 'image/webp', 75614, 0, 'Tomates en rama'),
  ('seed-img-0004', 'prod-0004', 'seed-0004.webp', 'image/webp', 63244, 0, 'Lechuga romana'),
  ('seed-img-0005', 'prod-0005', 'seed-0005.webp', 'image/webp', 62018, 0, 'Zanahorias'),
  ('seed-img-0006', 'prod-0006', 'seed-0006.webp', 'image/webp', 31802, 0, 'Aguacates Hass'),
  ('seed-img-0007', 'prod-0007', 'seed-0007.webp', 'image/webp', 124192, 0, 'Fresas'),
  ('seed-img-0008', 'prod-0008', 'seed-0008.webp', 'image/webp', 44814, 0, 'Limones'),
  ('seed-img-0009', 'prod-0009', 'seed-0009.webp', 'image/webp', 222532, 0, 'Pan de masa madre'),
  ('seed-img-0010', 'prod-0010', 'seed-0010.webp', 'image/webp', 117834, 0, 'Hogaza de centeno'),
  ('seed-img-0011', 'prod-0011', 'seed-0011.webp', 'image/webp', 130664, 0, 'Baguette artesanal'),
  ('seed-img-0012', 'prod-0012', 'seed-0012.webp', 'image/webp', 63374, 0, 'Croissants de mantequilla'),
  ('seed-img-0013', 'prod-0013', 'seed-0013.webp', 'image/webp', 116198, 0, 'Pan integral de semillas'),
  ('seed-img-0014', 'prod-0014', 'seed-0014.webp', 'image/webp', 103150, 0, 'Brioche trenzado'),
  ('seed-img-0015', 'prod-0015', 'seed-0015.webp', 'image/webp', 32642, 0, 'Aceite de oliva virgen extra'),
  ('seed-img-0016', 'prod-0016', 'seed-0016.webp', 'image/webp', 86870, 0, 'Arroz basmati'),
  ('seed-img-0017', 'prod-0017', 'seed-0017.webp', 'image/webp', 102880, 0, 'Pasta integral'),
  ('seed-img-0018', 'prod-0018', 'seed-0018.webp', 'image/webp', 125600, 0, 'Lentejas pardinas'),
  ('seed-img-0019', 'prod-0019', 'seed-0019.webp', 'image/webp', 99628, 0, 'Garbanzos cocidos'),
  ('seed-img-0020', 'prod-0020', 'seed-0020.webp', 'image/webp', 26220, 0, 'Tomate triturado'),
  ('seed-img-0021', 'prod-0021', 'seed-0021.webp', 'image/webp', 95854, 0, 'Cafe molido natural'),
  ('seed-img-0022', 'prod-0022', 'seed-0022.webp', 'image/webp', 61638, 0, 'Miel de flores'),
  ('seed-img-0023', 'prod-0023', 'seed-0023.webp', 'image/webp', 30694, 0, 'Leche entera'),
  ('seed-img-0024', 'prod-0024', 'seed-0024.webp', 'image/webp', 43308, 0, 'Yogur natural'),
  ('seed-img-0025', 'prod-0025', 'seed-0025.webp', 'image/webp', 20600, 0, 'Queso manchego curado'),
  ('seed-img-0026', 'prod-0026', 'seed-0026.webp', 'image/webp', 43546, 0, 'Huevos camperos'),
  ('seed-img-0027', 'prod-0027', 'seed-0027.webp', 'image/webp', 26422, 0, 'Mantequilla sin sal'),
  ('seed-img-0028', 'prod-0028', 'seed-0028.webp', 'image/webp', 48062, 0, 'Queso fresco'),
  ('seed-img-0029', 'prod-0029', 'seed-0029.webp', 'image/webp', 30612, 0, 'Agua mineral'),
  ('seed-img-0030', 'prod-0030', 'seed-0030.webp', 'image/webp', 27972, 0, 'Zumo de naranja'),
  ('seed-img-0031', 'prod-0031', 'seed-0031.webp', 'image/webp', 42762, 0, 'Te verde en bolsitas'),
  ('seed-img-0032', 'prod-0032', 'seed-0032.webp', 'image/webp', 44770, 0, 'Infusion de manzanilla'),
  ('seed-img-0033', 'prod-0033', 'seed-0033.webp', 'image/webp', 98870, 0, 'Refresco de cola'),
  ('seed-img-0034', 'prod-0034', 'seed-0034.webp', 'image/webp', 27276, 0, 'Cerveza artesanal'),
  ('seed-img-0035', 'prod-0035', 'seed-0035.webp', 'image/webp', 36000, 0, 'Detergente para ropa'),
  ('seed-img-0036', 'prod-0036', 'seed-0036.webp', 'image/webp', 53280, 0, 'Lavavajillas liquido'),
  ('seed-img-0037', 'prod-0037', 'seed-0037.webp', 'image/webp', 18906, 0, 'Papel higienico'),
  ('seed-img-0038', 'prod-0038', 'seed-0038.webp', 'image/webp', 132844, 0, 'Bolsas de basura'),
  ('seed-img-0039', 'prod-0039', 'seed-0039.webp', 'image/webp', 13480, 0, 'Limpiador multiusos'),
  ('seed-img-0040', 'prod-0040', 'seed-0040.webp', 'image/webp', 11960, 0, 'Esponjas de cocina'),
  ('seed-img-0041', 'prod-0041', 'seed-0041.webp', 'image/webp', 26252, 0, 'Naranjas'),
  ('seed-img-0042', 'prod-0042', 'seed-0042.webp', 'image/webp', 62008, 0, 'Uvas'),
  ('seed-img-0043', 'prod-0043', 'seed-0043.webp', 'image/webp', 30428, 0, 'Patatas'),
  ('seed-img-0044', 'prod-0044', 'seed-0044.webp', 'image/webp', 92438, 0, 'Cebollas'),
  ('seed-img-0045', 'prod-0045', 'seed-0045.webp', 'image/webp', 17228, 0, 'Pimientos'),
  ('seed-img-0046', 'prod-0046', 'seed-0046.webp', 'image/webp', 98978, 0, 'Pepinos'),
  ('seed-img-0047', 'prod-0047', 'seed-0047.webp', 'image/webp', 62286, 0, 'Brocoli'),
  ('seed-img-0048', 'prod-0048', 'seed-0048.webp', 'image/webp', 62860, 0, 'Queso azul'),
  ('seed-img-0049', 'prod-0049', 'seed-0049.webp', 'image/webp', 148764, 0, 'Espinacas'),
  ('seed-img-0050', 'prod-0050', 'seed-0050.webp', 'image/webp', 37460, 0, 'Te negro en bolsitas')
) AS v(id, product_id, blob_key, content_type, size_bytes, sort_order, alt_text)
WHERE NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = v.product_id)
ON CONFLICT (id) DO NOTHING;

-- Limpia solo los pedidos dummy antiguos (del seed anterior) y crea dos nuevos
-- con el catalogo actual. Los pedidos reales no se tocan.
DELETE FROM orders WHERE id IN ('ord-seed-0001', 'ord-seed-0002');

INSERT INTO orders (id, status, customer_name, customer_phone, delivery_address, notes, total_cents, created_at, updated_at) VALUES
  ('ord-seed-0001', 'Pending', 'Maria Lopez', '+52 55 1234 5678', 'Av. Reforma 123, Ciudad de Mexico', 'Entregar por la tarde', 1042, '2026-12-10T15:30:00+00:00', '2026-12-10T15:30:00+00:00'),
  ('ord-seed-0002', 'Delivered', 'Carlos Ramirez', '+52 55 8765 4321', 'Calle Olivo 45, Guadalajara', NULL, 2596, '2026-12-11T11:00:00+00:00', '2026-12-12T10:00:00+00:00');

INSERT INTO order_items (id, order_id, product_id, product_name_snapshot, unit_price_cents, quantity, line_total_cents, sort_order) VALUES
  ('oi-seed-0001', 'ord-seed-0001', 'prod-0001', 'Manzanas Rojas 1 kg', 249, 2, 498, 0),
  ('oi-seed-0002', 'ord-seed-0001', 'prod-0023', 'Leche Entera 1 L', 115, 1, 115, 1),
  ('oi-seed-0003', 'ord-seed-0001', 'prod-0009', 'Pan de Masa Madre', 429, 1, 429, 2),
  ('oi-seed-0004', 'ord-seed-0002', 'prod-0015', 'Aceite de Oliva Virgen Extra 1 L', 1099, 1, 1099, 0),
  ('oi-seed-0005', 'ord-seed-0002', 'prod-0016', 'Arroz Basmati 1 kg', 349, 2, 698, 1),
  ('oi-seed-0006', 'ord-seed-0002', 'prod-0035', 'Detergente Ropa 30 Lavados', 799, 1, 799, 2);

COMMIT;
