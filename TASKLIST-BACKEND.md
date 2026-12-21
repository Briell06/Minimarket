# Tasklist — Backend

> Dueño: **Jorge** · Stack: Rust 2021 + Axum 0.8 + SQLx (PostgreSQL) · Código portado de Jenny `0023e2e`.
> Regla de oro: el backend actual está **probado en producción** (JEN STUDIO). Todo cambio pasa por `./tests/run-all.sh` en verde.

## Hecho (20 dic 2026) — Fase 0

- [x] Portar `Backend-Rust` completo de Jenny a `backend/` (src, migrations, Cargo.toml/lock) — idéntico al commit probado.
- [x] Llevar la suite de pruebas a `tests/` y adaptar `run-all.sh` a las rutas nuevas.
- [x] `deploy/run-local.sh` adapted (BD y uploads aislados en `.local-dev/`).
- [x] `deploy/generate-hash.py` para generar `ADMIN_PASSWORD_HASH` (PBKDF2-600k).
- [x] `.gitignore` raíz (target, node_modules, secretos, .db, uploads).
- [x] `cargo build --release` verde y `./tests/run-all.sh` sin fallos (verificar tras cada cambio).

## B1 — Verificación y baseline

- [ ] Dejar `./tests/run-all.sh` documentado en el `Readme.md` raíz (comandos de arranque local con `run-local.sh`).
- [ ] Probar el flujo manual una vez: `run-local.sh` → login panel → crear producto con foto → publicarlo → `GET /api/products` lo devuelve → `POST /api/orders` → cambiar estado del pedido.
- [ ] Fijar la contraseña de admin de **desarrollo** y no reutilizar nunca la de producción.

**Cierre:** cualquier persona del equipo puede levantar el backend y el flujo completo en < 10 min siguiendo el Readme.

## B2 — Seguridad y robustez (heredados de Jenny, pendientes)

- [ ] `journal_mode=WAL` + mantener `busy_timeout` (B2 de la auditoría de Jenny): una línea en la apertura del pool; probar con dos procesos leyendo/escribiendo.
- [ ] Logout que invalide de verdad (F11): token con `jti` + tabla/lista de revocación; hoy el token sigue vivo 8 h tras el logout.
- [ ] CSP básica en las respuestas (decidir si el backend sigue sirviendo estáticos o solo API — influye en la CSP).
- [ ] Límites de negocio: precio entre cotas sensatas (hoy acepta 0 y 1e308) y longitud máxima de nombre/descripción (Fase 4 del plan de Jenny).
- [ ] Revisar `ALLOWED_ORIGINS` en producción: vacío = mismo origen (correcto si Caddy hace proxy; si el frontend vive en otro origen, configurarlo explícitamente).

**Cierre:** cada punto con su prueba en `tests/` (auditoría → suite nueva o ampliada).

## B3 — Mantenibilidad

- [ ] Partir `main.rs` (~950 líneas) en módulos: `routes/products.rs`, `routes/orders.rs`, `routes/auth.rs`, `routes/admin.rs`, `images.rs` (el `imagen.rs` ya existe), `db.rs`. **Sin cambiar comportamiento**: la suite debe seguir dando lo de siempre después de cada módulo movido.
- [ ] Renombrar el paquete/binario `jenny-api` → `minimarket-api` (opcional pero recomendado ahora que es repo propio): `Cargo.toml`, `tests/run-all.sh`, Dockerfile cuando exista.
- [ ] Tests unitarios Rust de las funciones puras (slugify, sniff_image, cálculo de totales) — hoy solo hay pruebas de API集成.

**Cierre:** `cargo clippy` sin warnings nuevos + suite verde tras cada refactor.

## B4 — Adaptación de dominio (tras cerrar D1 del roadmap)

- [ ] Decidir modelo: ¿"sesiones" se renombran a "categorías" (cosmético, solo textos de la API) o se rehace la tabla? ¿Variantes con talla/color tienen sentido para un minimarket, o se usan como presentación (500 g, pack x6)?
- [ ] Si hay cambio de esquema: migración `0007_*.sql` nueva (nunca editar las existentes), probar sobre copia de BD con datos.
- [ ] Script de seed de productos demo (`deploy/seed.sql` o endpoint de pruebas) para desarrollo y demos.
- [ ] Moneda: el backend guarda céntimos y es agnóstico; documentar en el Readme qué moneda usa el frontend (D3).

**Cierre:** migración probada en base limpia y en copia con datos; suite verde.

## B5 — Empaquetado y CI (preparar para deploy)

- [ ] `Dockerfile` del backend: multi-stage `rust:1.100` → `debian:bookworm-slim`, usuario sin privilegios, healthcheck sobre `/api/health` (usar el de Jenny como plantilla, rutas `backend/`).
- [ ] Workflow GitHub Actions: `cargo check --locked --all-targets` + `cargo clippy` + `./tests/run-all.sh` (o al menos la suite `api`) en push/PR.
- [ ] Documentar variables de entorno en el Readme: `PORT`, `DATABASE_URL`, `UPLOADS_DIR`, `ADMIN_PASSWORD_HASH` (req), `AUTH_SIGNING_KEY` (req), `ALLOWED_ORIGINS`, `FRONTEND_DIR`, `RUST_LOG`.
- [ ] Imagen publicada en un registry (GHCR) con tag = commit, para que el deploy haga pull en vez de compilar en la VM.

**Cierre:** push a main deja CI verde e imagen disponible en GHCR.

## Referencias

- Auditoría y plan original de Jenny: `Jenny/Planning.md` (fases 4–9 pendientes = origen de B2/B3).
- Suite de pruebas: `tests/README.md` y `tests/run-all.sh`.
- Contrato de la API: `tests/audit-api.py` (98 comprobaciones) es la especificación viva.
