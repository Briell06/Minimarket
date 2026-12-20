# Tasklist — Deploy

> Dueño: **Jorge** · Objetivo: Minimarket en producción con HTTPS, datos persistentes y
> despliegue reproducible.
> Referencia ya probada: `Jenny/deploy/oracle/` (VM ARM + Docker Compose + Caddy + backups) y el
> `Dockerfile` de Jenny (backend Rust). La diferencia clave: el frontend de Minimarket es **SSR**
> (TanStack Start/nitro → servidor Node), no estáticos, así que el proxy debe enrutar a dos
> servicios.

## Arquitectura objetivo (propuesta)

```
Internet → Caddy (:80/:443, HTTPS automático)
             ├── /api, /uploads  → servicio `api`    (binario Rust jenny-api, :8080)
             └── resto           → servicio `web`    (TanStack Start node-server, :3000)
Volumen Docker `minimarket-data`   → SQLite (/app/data)
Volumen Docker `minimarket-uploads`→ fotos (/app/uploads)
```

Alternativas a evaluar en P0: VPS de pago (Hetzner/DO, más RAM/ancho), PaaS (Render/Fly — ojo:
SQLite y uploads exigen disco persistente; en algunos planes es limitado), o estáticos
(prerender de TanStack Start) si el catálogo puede ser semiestático — reduce el problema a
"API + estáticos" como Jenny. **Decidir antes de tocar Dockerfiles.**

## P0 — Decisiones de infraestructura

- [ ] **Hosting (D5 del roadmap)**: crear cuenta/proveedor; apuntar dominio (registro A/CNAME).
      Recomendación: Oracle Cloud Always Free si el tráfico es modesto (setup de Jenny probado;
      VM.Standard.A1.Free ARM, 4 OCPU/24 GB) o VPS de pago si se quiere sin límites free-tier.
- [ ] Firewall/security list: abrir 80, 443 (y 22 solo por clave SSH).
- [ ] Dominio definitivo + quien lo administra (para HTTPS automático de Caddy).
- [ ] Registry de imágenes: GHCR (gratis con el repo) para no compilar en la VM en cada deploy.

**Cierre:** proveedor contratado/creado, dominio apuntando, registry accesible.

## P1 — Imágenes Docker

- [ ] `deploy/docker/backend.Dockerfile`: multi-stage `rust:1.100-bookworm` →
      `debian:bookworm-slim`; copiar `backend/` (Cargo.*, migrations — `sqlx::migrate!` las
      incrusta en compile-time, usuario sin privilegios, `HEALTHCHECK` sobre `/api/health`,
      `ENTRYPOINT ["/app/jenny-api"]`. Plantilla: `Jenny/Dockerfile` (cambiar rutas a `backend/`).
- [ ] `deploy/docker/web.Dockerfile`: build del frontend TanStack Start.
      `oven/bun:1` (o node:22 si el compañero migra a npm) → `bun install` + `bun run build` →
      preset `node-server` → runtime `node:22-slim` con `.output/server/index.mjs`.
      Coordinar con el compañero el preset y las variables que necesite en runtime.
- [ ] `deploy/docker/docker-compose.yml`: servicios `api` + `web` + `caddy`, volúmenes
      `minimarket-data` y `minimarket-uploads`, `restart: unless-stopped`, healthchecks.
- [ ] `deploy/docker/Caddyfile`: sitio único; `handle /api/* y /uploads/*` → `reverse_proxy api:8080`;
      resto → `reverse_proxy web:3000`. Plantillas HTTP/dominio de `Jenny/deploy/oracle/Caddyfile.*`.
- [ ] Probar en local con `docker compose up` antes de tocar la VM (mismo compose dev/pre).

**Cierre:** `docker compose up` en local sirve API + tienda + panel por un solo origen.

## P2 — Secretos y configuración

- [ ] Generar secretos de **producción** (nunca reutilizar los de Jenny ni los de prueba):
      - `ADMIN_PASSWORD_HASH` → `python3 deploy/generate-hash.py "<contraseña nueva>"`
      - `AUTH_SIGNING_KEY` → 32+ caracteres aleatorios (`openssl rand -base64 48`).
- [ ] `.env` en la VM (fuera del repo; el `.gitignore` ya lo cubre) con:
      `PORT=8080`, `DATABASE_URL=sqlite:///app/data/minimarket.db?mode=rwc`,
      `UPLOADS_DIR=/app/uploads`, `ADMIN_PASSWORD_HASH`, `AUTH_SIGNING_KEY`,
      `ALLOWED_ORIGINS` (vacío si Caddy hace mismo origen), `RUST_LOG=info`.
- [ ] Variables del frontend SSR (puerto, URL pública de la API si no es mismo origen).
- [ ] Script `deploy/generate-secrets.sh` (adaptar el de Jenny) para no pegar secretos a mano.

**Cierre:** ningún secreto en el repo; rotación documentada (cambiar hash = nueva contraseña de admin).

## P3 — Datos persistentes y backups

- [ ] Verificar montaje de volúmenes: crear producto con foto → `docker compose down && up` →
      sigue ahí (Jenny sufrió el riesgo C3: datos en disco efímero).
- [ ] `deploy/backup.sh` en la VM: copiar SQLite (con `sqlite3 .backup` o parquet en frío) +
      `uploads/` a destino externo (u otro bucket/disco); `restore.sh` para restaurar.
      Adaptar `Jenny/deploy/backup.sh` y `restore.sh`.
- [ ] Cron diario de backup + **probar el restore una vez** (backup sin restore probado = no hay).
- [ ] Política de retención (p. ej. 7 diarios + 4 semanales).

**Cierre:** backup automático corriendo y restore comprobado en VM desechable.

## P4 — Red, HTTPS y seguridad

- [ ] Caddy emitiendo certificado real (dominio apuntando a la VM); comprobar redirect HTTP→HTTPS.
- [ ] URLs de imágenes por HTTPS: verificar que las devueltas por la API no sean `http://`
      (mixed content — Jenny perdió fotos en producción por esto, C1). Ajustar
      `PUBLIC_SCHEME`/URLs base si hiciera falta.
- [ ] Cabeceras de seguridad vía Caddy si el backend no las pone en el camino proxy
      (HSTS ya las pone el backend para API; revisar estáticos).
- [ ] `ALLOWED_ORIGINS` revisado: vacío = mismo origen (lo correcto con este proxy).
- [ ] SSH por clave (sin contraseñas), `ufw`/security list mínima, actualizaciones automáticas
      de seguridad en la VM (`unattended-upgrades`).

**Cierre:** HTTPS válido, sin mixed content, cabeceras revisadas con `curl -I`.

## P5 — CI/CD

- [ ] GitHub Actions (`.github/workflows/ci.yml`): backend (`cargo check --locked --all-targets`,
      `cargo clippy`, suite `tests/audit-api.py`) + frontend (`bun run check && bun run build`).
      Plantilla: `Jenny/.github/workflows/ci.yml`.
- [ ] Workflow de imagen: en push a `main`, build+push de `backend` y `web` a GHCR con tag = SHA.
- [ ] `deploy/deploy.sh` (plantilla `Jenny/deploy/oracle/deploy.sh`): SSH a la VM →
      `docker compose pull` → backup previo de BD → `docker compose up -d` → smoke de health.
      Disparo manual (`workflow_dispatch`) o automático tras CI verde.
- [ ] Rollback documentado: tag anterior de la imagen + restore de backup si la migración falla.

**Cierre:** `git push` a main → imagen publicada → deploy con un comando → sitio actualizado.

## P6 — Verificación post-deploy (checklist)

- [ ] `GET https://dominio/api/health` → `{"status":"ok","database":"sqlite"}`.
- [ ] Flujo completo en producción: panel login → crear producto con foto → publicarlo →
      aparece en la tienda → pedido de prueba → cambiar estado del pedido.
- [ ] Fotos sirviéndose por HTTPS con `Cache-Control` correcto.
- [ ] `curl -I` del sitio: HSTS, content-type, gzip/brotli.
- [ ] Reinicio del contenedor: datos y fotos intactos (P3).
- [ ] Backup del día visible y restore probado.

**Cierre:** checklist completado y pegado en el issue/PR de lanzamiento.

## P7 — Monitorización y operación

- [ ] Uptime: ping externo a `/api/health` cada 1-5 min (Uptime Kuma self-hosted o servicio
      externo) con aviso a Telegram/email.
- [ ] Logs: `docker compose logs` accesibles; rotación configurada (`logging: driver: json-file,
      max-size`).
- [ ] Alerta de disco (las fotos crecen): `df` en cron o monitorización; límite conocido del plan.
- [ ] Runbook en `deploy/README.md`: cómo actualizar, rotar contraseña de admin, restaurar backup,
      qué hacer si el certificado falla, contactos.

**Cierre:** runbook escrito y probado en frío (alguien más del equipo podría seguirlo).

## Referencias

- `Jenny/deploy/oracle/README.md` — pasos de VM, security list, deploy y backups (probado).
- `Jenny/Dockerfile` — patrón multi-stage del backend Rust.
- `Jenny/deploy/backup.sh` / `restore.sh` — backups SQLite + uploads.
- variables del backend: `backend/src/main.rs` (`env_or`, `main`) y `TASKLIST-BACKEND.md` B5.
