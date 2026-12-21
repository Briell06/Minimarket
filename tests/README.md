# Tests

Suites que se ejecutan contra el backend real arrancado en local. No usan dobles: lo que se
comprueba es el comportamiento observable de la API.

Portadas de `Jenny/tests` (commit `0023e2e`) y adaptadas a Minimarket:

- `audit-api.py` es la suite del backend y **es la que manda**: cubre 98 comprobaciones de la API.
- Los cuatro `.mjs` son pruebas de **contrato del cliente API del frontend**: importan
  `../Frontend/src/api.ts` (el cliente de Jenny). El frontend de Minimarket (TanStack Start) aún no
  tiene cliente propio, así que `run-all.sh` las **omite** hasta que exista
  `frontend/src/api.ts` (o ajustes `API_CLIENT` para señalar donde esté). Son referencia útil:
  cuando el compañero escriba su cliente, estas suites marcan lo que debe comportamiento-comportar
  (ver `TASKLIST-FRONTEND.md`, tarea F4).

## Ejecutarlo todo

```bash
./tests/run-all.sh
```

El script compila el backend, genera un hash PBKDF2 de pruebas, levanta el servidor con una base de
datos limpia y ejecuta cada suite por separado. Al final resume cuántas pasan, fallan u omiten.

Cada suite corre con **su propia base de datos** porque comparten estado (crean productos, tallas y
pedidos). Si se ejecutaran todas sobre la misma, los productos que deja una suite contaminarían los
conteos de la siguiente.

Requisitos: `cargo` y `python3` (y `docker` o `node 22` para las suites de contrato cuando existan).

## Qué prueba cada archivo

| Archivo | Qué cubre | Estado |
|---|---|---|
| `audit-api.py` | API completa: autenticación, CRUD de productos y variantes, stock y carrera de pedidos, subida de imágenes, paginación y casos límite | 98/98 |
| `test-415.mjs` | Que las escrituras del panel funcionan con el `api.ts` real (el bug de `Content-Type` que devolvía 415) | omitida hasta tener cliente |
| `test-gallery.mjs` | Panel de fotos: progreso de subida, galería, reordenación, texto alternativo y rechazo de ficheros que no valen | ídem |
| `test-paginacion.mjs` | Paginación del catálogo: recorrido completo, búsqueda y filtros en el servidor, parámetros absurdos | ídem |
| `test-dinero.mjs` | Dinero en céntimos: sumas exactas, la API habla en euros y el histórico guarda importes exactos | ídem |

## Ejecutar una suite suelta

```bash
cd backend && cargo build --release
export ADMIN_PASSWORD_HASH="$(python3 ../deploy/generate-hash.py 'AuditPass2026')"
export AUTH_SIGNING_KEY='clave-local-de-al-menos-32-caracteres'
export PORT=8099
export DATABASE_URL="postgresql://devuser:87acc01c1f11bbc7f226274ec5924291cc452e2ebef411d1@localhost:5432/minimarket_test"
export UPLOADS_DIR=/tmp/minimarket-test/uploads
./backend/target/release/jenny-api &

# La de API es Python:
python3 tests/audit-api.py
```

La contraseña que usan las pruebas es `AuditPass2026`. Si la cambias, cámbiala también en
`audit-api.py` y en los cuatro `.mjs`.

## Nota sobre las imágenes

El backend Rust optimiza las fotos al subirlas (WebP con o sin pérdida según transparencia;
miniaturas de 600 px; endpoint de reproceso). Por eso `audit-api.py` comprueba el invariante
**metadatos de la BD ↔ fichero servido** y no que el fichero guardado sea idéntico al subido.
Ojo: en Jenny se decidió el 15 dic 2026 guardar las fotos tal cual se suben, pero eso se aplicó
solo al backend PHP de IONOS; el Rust conserva el pipeline de optimización. Decisión pendiente
para Minimarket: ver `TASKLIST-BACKEND.md` (B4).

## Antes de tocar la API

Ejecuta `./tests/run-all.sh`. La suite limpia lo que crea y devuelve código de salida distinto de
cero si algo falla, así que vale como puerta en un pipeline.
