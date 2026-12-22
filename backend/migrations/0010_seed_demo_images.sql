-- Fotos demo empaquetadas en la imagen del backend (/app/uploads/seed-XXXX.webp).
--
-- Se enlazan por slug para cubrir tanto los productos con ID fijo del seed local
-- (prod-0001...) como los productos con UUID creados desde la API en Render.
-- Es idempotente: no inserta fotos si el producto ya tiene alguna.

INSERT INTO product_images (id, product_id, blob_key, content_type, size_bytes, sort_order, alt_text)
SELECT v.id, p.id, v.blob_key, v.content_type, v.size_bytes, v.sort_order, v.alt_text
FROM (VALUES
  ('seed-img-0001', 'manzanas-rojas-1-kg', 'seed-0001.webp', 'image/webp', 69590, 0, 'Manzanas rojas'),
  ('seed-img-0002', 'platanos-canarios-1-kg', 'seed-0002.webp', 'image/webp', 18138, 0, 'Platanos'),
  ('seed-img-0003', 'tomates-rama-1-kg', 'seed-0003.webp', 'image/webp', 75614, 0, 'Tomates en rama'),
  ('seed-img-0004', 'lechuga-romana', 'seed-0004.webp', 'image/webp', 63244, 0, 'Lechuga romana'),
  ('seed-img-0005', 'zanahorias-1-kg', 'seed-0005.webp', 'image/webp', 62018, 0, 'Zanahorias'),
  ('seed-img-0006', 'aguacates-hass-2-uds', 'seed-0006.webp', 'image/webp', 31802, 0, 'Aguacates Hass'),
  ('seed-img-0007', 'fresas-500-g', 'seed-0007.webp', 'image/webp', 124192, 0, 'Fresas'),
  ('seed-img-0008', 'limones-1-kg', 'seed-0008.webp', 'image/webp', 44814, 0, 'Limones'),
  ('seed-img-0009', 'pan-de-masa-madre', 'seed-0009.webp', 'image/webp', 222532, 0, 'Pan de masa madre'),
  ('seed-img-0010', 'hogaza-de-centeno', 'seed-0010.webp', 'image/webp', 117834, 0, 'Hogaza de centeno'),
  ('seed-img-0011', 'baguette-artesanal', 'seed-0011.webp', 'image/webp', 130664, 0, 'Baguette artesanal'),
  ('seed-img-0012', 'croissants-de-mantequilla-4-uds', 'seed-0012.webp', 'image/webp', 63374, 0, 'Croissants de mantequilla'),
  ('seed-img-0013', 'pan-integral-de-semillas', 'seed-0013.webp', 'image/webp', 116198, 0, 'Pan integral de semillas'),
  ('seed-img-0014', 'brioche-trenzado', 'seed-0014.webp', 'image/webp', 103150, 0, 'Brioche trenzado'),
  ('seed-img-0015', 'aceite-de-oliva-virgen-extra-1-l', 'seed-0015.webp', 'image/webp', 32642, 0, 'Aceite de oliva virgen extra'),
  ('seed-img-0016', 'arroz-basmati-1-kg', 'seed-0016.webp', 'image/webp', 86870, 0, 'Arroz basmati'),
  ('seed-img-0017', 'pasta-integral-500-g', 'seed-0017.webp', 'image/webp', 102880, 0, 'Pasta integral'),
  ('seed-img-0018', 'lentejas-pardinas-1-kg', 'seed-0018.webp', 'image/webp', 125600, 0, 'Lentejas pardinas'),
  ('seed-img-0019', 'garbanzos-cocidos-400-g', 'seed-0019.webp', 'image/webp', 99628, 0, 'Garbanzos cocidos'),
  ('seed-img-0020', 'tomate-triturado-700-g', 'seed-0020.webp', 'image/webp', 26220, 0, 'Tomate triturado'),
  ('seed-img-0021', 'cafe-molido-natural-250-g', 'seed-0021.webp', 'image/webp', 95854, 0, 'Cafe molido natural'),
  ('seed-img-0022', 'miel-de-flores-500-g', 'seed-0022.webp', 'image/webp', 61638, 0, 'Miel de flores'),
  ('seed-img-0023', 'leche-entera-1-l', 'seed-0023.webp', 'image/webp', 30694, 0, 'Leche entera'),
  ('seed-img-0024', 'yogur-natural-4x125-g', 'seed-0024.webp', 'image/webp', 43308, 0, 'Yogur natural'),
  ('seed-img-0025', 'queso-manchego-curado-250-g', 'seed-0025.webp', 'image/webp', 20600, 0, 'Queso manchego curado'),
  ('seed-img-0026', 'huevos-camperos-docena', 'seed-0026.webp', 'image/webp', 43546, 0, 'Huevos camperos'),
  ('seed-img-0027', 'mantequilla-sin-sal-250-g', 'seed-0027.webp', 'image/webp', 26422, 0, 'Mantequilla sin sal'),
  ('seed-img-0028', 'queso-fresco-400-g', 'seed-0028.webp', 'image/webp', 48062, 0, 'Queso fresco'),
  ('seed-img-0029', 'agua-mineral-1-5-l', 'seed-0029.webp', 'image/webp', 30612, 0, 'Agua mineral'),
  ('seed-img-0030', 'zumo-de-naranja-1-l', 'seed-0030.webp', 'image/webp', 27972, 0, 'Zumo de naranja'),
  ('seed-img-0031', 'te-verde-20-bolsitas', 'seed-0031.webp', 'image/webp', 42762, 0, 'Te verde en bolsitas'),
  ('seed-img-0032', 'infusion-de-manzanilla-20-bolsitas', 'seed-0032.webp', 'image/webp', 44770, 0, 'Infusion de manzanilla'),
  ('seed-img-0033', 'refresco-de-cola-2-l', 'seed-0033.webp', 'image/webp', 98870, 0, 'Refresco de cola'),
  ('seed-img-0034', 'cerveza-artesanal-33-cl', 'seed-0034.webp', 'image/webp', 27276, 0, 'Cerveza artesanal'),
  ('seed-img-0035', 'detergente-ropa-30-lavados', 'seed-0035.webp', 'image/webp', 36000, 0, 'Detergente para ropa'),
  ('seed-img-0036', 'lavavajillas-liquido-1-l', 'seed-0036.webp', 'image/webp', 53280, 0, 'Lavavajillas liquido'),
  ('seed-img-0037', 'papel-higienico-12-rollos', 'seed-0037.webp', 'image/webp', 18906, 0, 'Papel higienico'),
  ('seed-img-0038', 'bolsas-basura-30-l-20-uds', 'seed-0038.webp', 'image/webp', 132844, 0, 'Bolsas de basura'),
  ('seed-img-0039', 'limpiador-multiusos-750-ml', 'seed-0039.webp', 'image/webp', 13480, 0, 'Limpiador multiusos'),
  ('seed-img-0040', 'esponjas-de-cocina-3-uds', 'seed-0040.webp', 'image/webp', 11960, 0, 'Esponjas de cocina'),
  ('seed-img-0041', 'naranjas-1-kg', 'seed-0041.webp', 'image/webp', 26252, 0, 'Naranjas'),
  ('seed-img-0042', 'uvas-500-g', 'seed-0042.webp', 'image/webp', 62008, 0, 'Uvas'),
  ('seed-img-0043', 'patatas-1-kg', 'seed-0043.webp', 'image/webp', 30428, 0, 'Patatas'),
  ('seed-img-0044', 'cebollas-1-kg', 'seed-0044.webp', 'image/webp', 92438, 0, 'Cebollas'),
  ('seed-img-0045', 'pimientos-500-g', 'seed-0045.webp', 'image/webp', 17228, 0, 'Pimientos'),
  ('seed-img-0046', 'pepinos-1-kg', 'seed-0046.webp', 'image/webp', 98978, 0, 'Pepinos'),
  ('seed-img-0047', 'brocoli-1-ud', 'seed-0047.webp', 'image/webp', 62286, 0, 'Brocoli'),
  ('seed-img-0048', 'queso-azul-200-g', 'seed-0048.webp', 'image/webp', 62860, 0, 'Queso azul'),
  ('seed-img-0049', 'espinacas-400-g', 'seed-0049.webp', 'image/webp', 148764, 0, 'Espinacas'),
  ('seed-img-0050', 'te-negro-20-bolsitas', 'seed-0050.webp', 'image/webp', 37460, 0, 'Te negro en bolsitas')
) AS v(id, slug, blob_key, content_type, size_bytes, sort_order, alt_text)
JOIN products p ON p.slug = v.slug
WHERE NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id)
ON CONFLICT (id) DO NOTHING;
