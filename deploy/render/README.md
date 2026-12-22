# Render — Boommarket backend

Configuración lista para desplegar solo el backend (Rust/Axum + PostgreSQL) en Render.

## Archivos

- `render.yaml` (raíz): Blueprint con el web service `boommarket-api` y la base `boommarket-db`.
- `backend/Dockerfile`: build multi-stage `rust:1.100-bookworm` → `debian:bookworm-slim`, usuario sin privilegios y healthcheck.
- `backend/.dockerignore`: excluye `target/`, `uploads/`, `.env*` y basura del contexto de build.
- `backend/.env.example`: referencia de variables de entorno del backend.

## Desplegar con Blueprint

1. Sube `render.yaml`, `backend/Dockerfile` y `backend/.dockerignore` al repo (`master`).
2. Abre el Blueprint:
   <https://dashboard.render.com/blueprint/new?repo=https://github.com/Briell06/Minimarket>
3. Completa las variables que Render pide al crear (`sync: false`):
   - `ADMIN_PASSWORD_HASH`: `python3 deploy/generate-hash.py '<contraseña-admin>'`
   - `ALLOWED_ORIGINS`: origen del frontend, por ejemplo `https://boommarket-web.onrender.com` (varios separados por coma).
4. `AUTH_SIGNING_KEY` la genera Render automáticamente; `DATABASE_URL` se toma de `boommarket-db`.
5. Click **Apply**. Las migraciones (`sqlx::migrate!`) corren solas al arrancar el backend.

Healthcheck: `GET https://<servicio>.onrender.com/api/health` → `{"status":"ok","database":"postgresql"}`.

## Variables

| Variable | En Render |
| --- | --- |
| `DATABASE_URL` | `fromDatabase` → `boommarket-db.connectionString` |
| `ADMIN_PASSWORD_HASH` | Secreto pedido en el Dashboard (no se commitea) |
| `AUTH_SIGNING_KEY` | `generateValue: true` |
| `UPLOADS_DIR` | `/app/uploads` |
| `PORT` | `10000` |
| `PUBLIC_SCHEME` | `https` (URLs de imágenes sin mixed content) |
| `ALLOWED_ORIGINS` | Origen público del frontend |
| `RUST_LOG` | `info` |

`FRONTEND_DIR` no se configura: el frontend corre como servicio aparte y usa
`API_BASE_URL=https://<servicio>.onrender.com/api`.

## Plan Free vs producción

Por defecto el Blueprint usa planes `free` para poder desplegar sin tarjeta:

- El web service free se duerme tras 15 min sin tráfico y tiene filesystem efímero:
  **las imágenes subidas se pierden al reiniciar o redeployar**.
- Render Postgres free vence a los 30 días (luego hay 14 días de gracia para pasar a pago)
  y solo se permite una base free activa por workspace.
- No se puede adjuntar disco persistente a un web service free.

Para un entorno que conserve fotos y datos, cambia en `render.yaml`:

```yaml
databases:
  - name: boommarket-db
    plan: 0.5c-1g # o superior; evita el vencimiento de 30 días

services:
  - type: web
    name: boommarket-api
    plan: 0.5c-512mb # plan pagado (requisito para disco)
    disk:
      name: boommarket-uploads
      mountPath: /app/uploads
      sizeGB: 1
```

El disco deshabilita zero-downtime deploys y escala a una sola instancia; es lo esperado
para uploads locales. Si más adelante se necesita escalar, mueve las imágenes a object storage.

## Datos demo (manual)

Con la `External Database URL` de `boommarket-db`:

```bash
psql "<EXTERNAL_DATABASE_URL>" -f deploy/seed-dummy-data.sql
```

La migración `0009_simplify_catalog.sql` es destructiva: respalda antes de aplicar en una
base con datos reales.

## Validar el Blueprint en local

```bash
render blueprints validate render.yaml
```

Si no tienes el CLI de Render:

```bash
curl -fsSL https://raw.githubusercontent.com/render-oss/cli/main/bin/install.sh | sh
```
