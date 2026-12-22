# Render — Boommarket (API + frontend SSR)

Configuración lista para desplegar en Render:

- `boommarket-api`: backend Rust/Axum en Docker + Render Postgres.
- `boommarket-web`: frontend TanStack Start/Nitro (SSR) en runtime nativo Node con Bun.

## Archivos

- `render.yaml` (raíz): Blueprint con ambos web services y la base `boommarket-db`.
- `backend/Dockerfile`: build multi-stage `rust:1.100-bookworm` → `debian:bookworm-slim`, usuario sin privilegios y healthcheck.
- `backend/.dockerignore`: excluye `target/`, `uploads/`, `.env*` y basura del contexto de build.
- `backend/seed-images`: fotos demo deterministas (`seed-0001.webp` + `_thumb.webp`) que se copian a `/app/uploads` dentro de la imagen Docker y la migración `0010` enlaza por slug.
- `backend/.env.example`: referencia de variables de entorno del backend.
- `frontend/.env.example`: referencia de variables del frontend (`VITE_*` se embeben en build).

## Desplegar con Blueprint

1. Sube `render.yaml` y los cambios de `backend/`/`frontend/` al repo (`master`).
2. Abre el Blueprint:
   <https://dashboard.render.com/blueprint/new?repo=https://github.com/Briell06/Minimarket>
3. Completa las variables que Render pide al crear (`sync: false`):
   - `ADMIN_PASSWORD_HASH`: `python3 deploy/generate-hash.py '<contraseña-admin>'`
   - `VITE_CLERK_PUBLISHABLE_KEY`: publishable key de Clerk.
   - `CLERK_SECRET_KEY`: secret key de Clerk (misma instancia que la publishable).
4. `AUTH_SIGNING_KEY` la genera Render; `DATABASE_URL` se toma de `boommarket-db`.
5. Click **Apply**.

El frontend compila con `bun install --frozen-lockfile && bun run build` dentro de
`frontend/` y arranca con `node .output/server/index.mjs`.

Healthchecks:

- Backend: `GET https://boommarket-api.onrender.com/api/health` → `{"status":"ok","database":"postgresql"}`.
- Frontend: `GET https://boommarket-web.onrender.com/favicon.ico` → `200`.

> Las URLs públicas asumen los nombres de servicio de `render.yaml`. Si renombras un
> servicio, agrega un dominio propio o cambias la URL `onrender.com`, actualiza
> `ALLOWED_ORIGINS` (backend), `API_BASE_URL` y `VITE_SITE_URL` (frontend).

## Variables

### Backend (`boommarket-api`)

| Variable | En Render |
| --- | --- |
| `DATABASE_URL` | `fromDatabase` → `boommarket-db.connectionString` |
| `ADMIN_PASSWORD_HASH` | Secreto pedido en el Dashboard (no se commitea) |
| `AUTH_SIGNING_KEY` | `generateValue: true` |
| `UPLOADS_DIR` | `/app/uploads` |
| `PORT` | `10000` |
| `PUBLIC_SCHEME` | `https` (URLs de imágenes sin mixed content) |
| `ALLOWED_ORIGINS` | `https://boommarket-web.onrender.com` |
| `RUST_LOG` | `info` |

`FRONTEND_DIR` no se configura: el frontend corre como servicio aparte y las server
functions llaman al API por `API_BASE_URL`.

### Frontend (`boommarket-web`)

| Variable | Cuándo se usa | Valor en Render |
| --- | --- | --- |
| `API_BASE_URL` | Runtime SSR (server functions) | `https://boommarket-api.onrender.com/api` |
| `VITE_SITE_URL` | Build (canonical, OG, JSON-LD, sitemap, robots) | `https://boommarket-web.onrender.com` |
| `VITE_CLERK_PUBLISHABLE_KEY` | Build + cliente | Secreto pedido en el Dashboard |
| `CLERK_SECRET_KEY` | Runtime SSR | Secreto pedido en el Dashboard |
| `HOST` / `PORT` | Runtime | `0.0.0.0` / `10000` |
| `BUN_VERSION` | Build + runtime | `1.4.5` (fijado al lockfile local) |

Notas de Clerk:

- Usa claves de la misma instancia (test o production, nunca mezcladas).
- En el dashboard de Clerk agrega `https://boommarket-web.onrender.com` como origen/dominio permitido.
- `VITE_CLERK_PUBLISHABLE_KEY` y `VITE_SITE_URL` deben existir durante el **build**;
  si cambian, hay que redeployar el frontend para regenerar el bundle.

## Plan Free vs producción

Por defecto el Blueprint usa planes `free` para poder desplegar sin tarjeta:

- El web service free se duerme tras 15 min sin tráfico y despierta en ~1 min.
- El filesystem del backend free es efímero: **las imágenes demo van empaquetadas en la imagen Docker (`backend/seed-images`) y sobreviven a reinicios/redeploys**; las fotos subidas desde el panel durante la demo se pierden al reiniciar o redeployar.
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
El frontend puede seguir en Free o pasar a `0.5c-512mb` si se quiere evitar el spin-down.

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
