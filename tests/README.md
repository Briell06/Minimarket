# Tests

Suites que se ejecutan contra el backend real. No usan dobles: comprueban el comportamiento
observable de la API.

- `audit-api.py` es la suite activa del backend: **103 comprobaciones** sobre login, categorías,
  productos, imágenes, pedidos por `productId`, dinero en céntimos, paginación, auth y cabeceras.
- Las antiguas suites `.mjs` de contrato del cliente se retiraron: dependían de un cliente API
  anterior y de los contratos eliminados de variantes, sesiones y premium.

## Ejecutarlo todo

```bash
./tests/run-all.sh
```

El script compila el backend, genera un hash PBKDF2 de pruebas, levanta PostgreSQL con una base
limpia por suite, arranca el servidor y lo apaga al terminar. Resume cuántas suites pasan o fallan.

Requisitos: `cargo`, `python3`, `psql` y acceso a PostgreSQL local (`PG_ADMIN_URL` permite cambiarlo).

## Ejecutar la auditoría suelta

```bash
cd backend && cargo build --release
export ADMIN_PASSWORD_HASH="$(python3 ../deploy/generate-hash.py 'AuditPass2026')"
export AUTH_SIGNING_KEY='clave-local-de-al-menos-32-caracteres'
export PORT=8099
export DATABASE_URL="postgresql://devuser:87acc01c1f11bbc7f226274ec5924291cc452e2ebef411d1@localhost:5432/minimarket_test"
export UPLOADS_DIR=/tmp/minimarket-test/uploads
./backend/target/release/jenny-api &

AUDIT_BASE="http://127.0.0.1:8099" python3 tests/audit-api.py
```

La contraseña de pruebas es `AuditPass2026`. `AUDIT_BASE` permite apuntar a otro puerto.

## Qué cubre `audit-api.py`

- Login admin, rate limiting, tokens y logout.
- Categorías: CRUD, visibilidad, slug duplicado, conteo de publicados y `ON DELETE SET NULL`.
- Productos: CRUD, slugs, asociación a categoría, filtro por slug, búsqueda, ofertas y paginación.
- Contrato actual: sin variantes, sin sesiones, sin premium y sin fondos de sesión.
- Imágenes: subida, rechazo por bytes, metadatos, orden y cabeceras de `/uploads`.
- Pedidos: `productId`, totales exactos en céntimos, validaciones y respuesta de admin.
- Cabeceras de seguridad, CORS y cache.

## Datos demo

`deploy/seed-dummy-data.sql` no forma parte de la suite: se ejecuta manualmente sobre una base ya
migrada para cargar 6 categorías, 40 productos y 2 pedidos de ejemplo.
