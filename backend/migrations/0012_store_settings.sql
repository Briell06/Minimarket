-- Ajustes de la tienda (una sola fila). De momento: tasa USD -> CUP que fija el admin.
CREATE TABLE IF NOT EXISTS store_settings (
    id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    usd_to_cup DOUBLE PRECISION CHECK (usd_to_cup IS NULL OR usd_to_cup > 0),
    updated_at TEXT NOT NULL
);

INSERT INTO store_settings (id, usd_to_cup, updated_at)
VALUES (1, NULL, to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))
ON CONFLICT (id) DO NOTHING;
