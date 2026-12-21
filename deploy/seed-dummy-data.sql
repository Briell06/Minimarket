-- Datos de prueba para desarrollo local (Boommarket).
-- Uso: psql "$DATABASE_URL" -f deploy/seed-dummy-data.sql
-- Es idempotente: se puede ejecutar varias veces sin duplicar filas.
-- Las imagenes referenciadas viven en UPLOADS_DIR/products/*.jpeg.

BEGIN;

INSERT INTO catalog_sessions (id, slug, name, description, sort_order, visible, background_image, created_at, updated_at) VALUES
  ('ses-verano-2026', 'verano-2026', 'Verano 2026', 'Prendas ligeras para los dias de calor.', 1, TRUE, NULL, '2026-12-01T09:00:00+00:00', '2026-12-01T09:00:00+00:00'),
  ('ses-esenciales', 'esenciales', 'Esenciales', 'Los basicos de cada dia.', 2, TRUE, NULL, '2026-12-01T09:05:00+00:00', '2026-12-01T09:05:00+00:00'),
  ('ses-invierno', 'invierno-2026', 'Invierno 2026', 'Borrador de temporada (oculta en la tienda).', 3, FALSE, NULL, '2026-12-01T09:10:00+00:00', '2026-12-01T09:10:00+00:00')
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (id, slug, name, description, base_price_cents, original_price_cents, published, is_premium, premium_rank, session_id, created_at, updated_at) VALUES
  ('11111111-1111-4111-8111-111111111111', 'camisa-lino-brisa', 'Camisa de Lino Brisa', 'Camisa ligera de lino con botones de nacar y corte relajado.', 3499, 4599, TRUE, FALSE, NULL, 'ses-verano-2026', '2026-12-01T10:00:00+00:00', '2026-12-01T10:00:00+00:00'),
  ('22222222-2222-4222-8222-222222222222', 'vestido-midi-oliva', 'Vestido Midi Oliva', 'Vestido midi en viscosa con cinturon ajustable.', 5899, NULL, TRUE, FALSE, NULL, 'ses-verano-2026', '2026-12-02T10:00:00+00:00', '2026-12-02T10:00:00+00:00'),
  ('33333333-3333-4333-8333-333333333333', 'pantalon-cargo-duna', 'Pantalon Cargo Duna', 'Pantalon cargo de algodon con bolsillos laterales.', 4999, 6499, TRUE, FALSE, NULL, 'ses-esenciales', '2026-12-03T10:00:00+00:00', '2026-12-03T10:00:00+00:00'),
  ('44444444-4444-4444-8444-444444444444', 'chaqueta-premium-cobre', 'Chaqueta Premium Cobre', 'Chaqueta de edicion limitada tejida en Italia.', 12900, 15900, TRUE, TRUE, 1, 'ses-esenciales', '2026-12-04T10:00:00+00:00', '2026-12-04T10:00:00+00:00'),
  ('55555555-5555-4555-8555-555555555555', 'camiseta-basica-algodon', 'Camiseta Basica Algodon', 'Camiseta de algodon organico peinado, cuello redondo.', 1999, NULL, TRUE, FALSE, NULL, 'ses-esenciales', '2026-12-05T10:00:00+00:00', '2026-12-05T10:00:00+00:00'),
  ('66666666-6666-4666-8666-666666666666', 'pantalon-lana-invierno', 'Pantalon de Lana Invierno', 'Pantalon de lana fria, borrador sin publicar.', 8999, NULL, FALSE, FALSE, NULL, 'ses-invierno', '2026-12-06T10:00:00+00:00', '2026-12-06T10:00:00+00:00'),
  ('77777777-7777-4777-8777-777777777777', 'bufanda-premium-lana', 'Bufanda Premium Lana', 'Bufanda tejida a mano en lana merino.', 4500, NULL, TRUE, TRUE, 2, 'ses-verano-2026', '2026-12-07T10:00:00+00:00', '2026-12-07T10:00:00+00:00')
ON CONFLICT (id) DO NOTHING;

INSERT INTO product_premium (product_id, tagline, composition, fabric_weight_gsm, origin, care, tests, story, limited_units, updated_at) VALUES
  ('44444444-4444-4444-8444-444444444444', 'Tejido italiano de edicion limitada',
   '[{"fiber":"Lana merino","percent":70},{"fiber":"Seda","percent":30}]', 420, 'Italia',
   '["Lavar en seco unicamente","No usar secadora","Planchar a baja temperatura"]',
   '[{"name":"Pilling","method":"ISO 12945-2","result":"Grado 4"},{"name":"Solidez del color","method":"ISO 105-C06","result":"Grado 4-5"}]',
   'Nace de un telar familiar en Biella, con lana merino seleccionada a mano y un acabado suave al tacto.', 50, '2026-12-04T10:00:00+00:00'),
  ('77777777-7777-4777-8777-777777777777', 'Calidez artesanal en cada puntada',
   '[{"fiber":"Lana merino","percent":100}]', 300, 'Peru',
   '["Lavar a mano con agua fria","Secar en horizontal"]',
   '[{"name":"Encogimiento","method":"ISO 6330","result":"2 %"}]',
   'Tejida a mano por artesanas de Cusco con lana merino trazable.', 120, '2026-12-07T10:00:00+00:00')
ON CONFLICT (product_id) DO NOTHING;

INSERT INTO product_variants (id, product_id, size, color, sku, price_override_cents, stock_quantity, is_active) VALUES
  ('a1111111-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'S', 'Blanco', 'CAM-LINO-S-BLA', NULL, 12, TRUE),
  ('a1111111-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'M', 'Blanco', 'CAM-LINO-M-BLA', NULL, 8, TRUE),
  ('a1111111-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'L', 'Arena', 'CAM-LINO-L-ARE', 3699, 5, TRUE),
  ('a2222222-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'S', 'Oliva', 'VES-OLI-S', NULL, 6, TRUE),
  ('a2222222-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'M', 'Oliva', 'VES-OLI-M', NULL, 4, TRUE),
  ('a3333333-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'M', 'Caqui', 'PAN-CARGO-M-CAQ', NULL, 10, TRUE),
  ('a3333333-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333333', 'L', 'Negro', 'PAN-CARGO-L-NEG', NULL, 7, TRUE),
  ('a4444444-0000-4000-8000-000000000001', '44444444-4444-4444-8444-444444444444', 'M', 'Cobre', 'CHQ-PREM-M-COB', NULL, 3, TRUE),
  ('a4444444-0000-4000-8000-000000000002', '44444444-4444-4444-8444-444444444444', 'L', 'Cobre', 'CHQ-PREM-L-COB', NULL, 2, TRUE),
  ('a5555555-0000-4000-8000-000000000001', '55555555-5555-4555-8555-555555555555', 'S', 'Negro', 'CAM-BAS-S-NEG', NULL, 20, TRUE),
  ('a5555555-0000-4000-8000-000000000002', '55555555-5555-4555-8555-555555555555', 'M', 'Negro', 'CAM-BAS-M-NEG', NULL, 15, TRUE),
  ('a5555555-0000-4000-8000-000000000003', '55555555-5555-4555-8555-555555555555', 'M', 'Blanco', 'CAM-BAS-M-BLA', NULL, 18, TRUE),
  ('a6666666-0000-4000-8000-000000000001', '66666666-6666-4666-8666-666666666666', 'M', 'Gris', 'PAN-LANA-M-GRI', NULL, 9, TRUE),
  ('a7777777-0000-4000-8000-000000000001', '77777777-7777-4777-8777-777777777777', 'Unica', 'Ocre', 'BUF-PREM-U-OCR', NULL, 25, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO product_images (id, product_id, blob_key, content_type, size_bytes, sort_order, alt_text, variant_id) VALUES
  ('b1111111-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'products/seed-camisa-lino-1.jpeg', 'image/jpeg', 132796, 0, 'Camisa de lino Brisa en color blanco', NULL),
  ('b2222222-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'products/seed-vestido-oliva-1.jpeg', 'image/jpeg', 184952, 0, 'Vestido midi Oliva', NULL),
  ('b3333333-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'products/seed-pantalon-duna-1.jpeg', 'image/jpeg', 176059, 0, 'Pantalon cargo Duna', NULL),
  ('b4444444-0000-4000-8000-000000000001', '44444444-4444-4444-8444-444444444444', 'products/seed-chaqueta-cobre-1.jpeg', 'image/jpeg', 45234, 0, 'Chaqueta premium Cobre', NULL),
  ('b5555555-0000-4000-8000-000000000001', '55555555-5555-4555-8555-555555555555', 'products/seed-camiseta-basica-1.jpeg', 'image/jpeg', 173845, 0, 'Camiseta basica de algodon', NULL),
  ('b7777777-0000-4000-8000-000000000001', '77777777-7777-4777-8777-777777777777', 'products/seed-bufanda-premium-1.jpeg', 'image/jpeg', 84161, 0, 'Bufanda premium de lana', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, clerk_id, email, name, role, created_at, updated_at) VALUES
  ('u-admin-0001', 'user_seed_admin', 'admin@boommarket.test', 'Admin Boommarket', 'admin', '2026-12-01T09:00:00+00:00', '2026-12-01T09:00:00+00:00'),
  ('u-cust-0001', 'user_seed_maria', 'maria@example.com', 'Maria Lopez', 'customer', '2026-12-02T09:00:00+00:00', '2026-12-02T09:00:00+00:00'),
  ('u-cust-0002', 'user_seed_carlos', 'carlos@example.com', 'Carlos Ramirez', 'customer', '2026-12-03T09:00:00+00:00', '2026-12-03T09:00:00+00:00')
ON CONFLICT (id) DO NOTHING;

INSERT INTO orders (id, status, customer_name, customer_phone, delivery_address, notes, total_cents, created_at, updated_at) VALUES
  ('ord-seed-0001', 'Pending', 'Maria Lopez', '+52 55 1234 5678', 'Av. Reforma 123, Ciudad de Mexico', 'Entregar por la tarde', 7497, '2026-12-10T15:30:00+00:00', '2026-12-10T15:30:00+00:00'),
  ('ord-seed-0002', 'Delivered', 'Carlos Ramirez', '+52 55 8765 4321', 'Calle Olivo 45, Guadalajara', NULL, 17400, '2026-12-11T11:00:00+00:00', '2026-12-12T10:00:00+00:00')
ON CONFLICT (id) DO NOTHING;

INSERT INTO order_items (id, order_id, product_id, variant_id, product_name_snapshot, size_snapshot, color_snapshot, unit_price_cents, quantity, line_total_cents, sort_order) VALUES
  ('oi-seed-0001', 'ord-seed-0001', '11111111-1111-4111-8111-111111111111', 'a1111111-0000-4000-8000-000000000002', 'Camisa de Lino Brisa', 'M', 'Blanco', 3499, 1, 3499, 0),
  ('oi-seed-0002', 'ord-seed-0001', '55555555-5555-4555-8555-555555555555', 'a5555555-0000-4000-8000-000000000002', 'Camiseta Basica Algodon', 'M', 'Negro', 1999, 2, 3998, 1),
  ('oi-seed-0003', 'ord-seed-0002', '44444444-4444-4444-8444-444444444444', 'a4444444-0000-4000-8000-000000000001', 'Chaqueta Premium Cobre', 'M', 'Cobre', 12900, 1, 12900, 0),
  ('oi-seed-0004', 'ord-seed-0002', '77777777-7777-4777-8777-777777777777', 'a7777777-0000-4000-8000-000000000001', 'Bufanda Premium Lana', 'Unica', 'Ocre', 4500, 1, 4500, 1)
ON CONFLICT (id) DO NOTHING;

COMMIT;
