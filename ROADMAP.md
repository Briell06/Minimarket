# Roadmap — BoomMarket / Minimarket

> Fecha: 2026-12-22 · Repos: `BoomMarket/Minimarket`
> Backend portado de `Jorge-Luis-Herrera/Jenny` (JEN STUDIO) commit `0023e2e` y adaptado al dominio minimarket.

## Estado actual (snapshot)

| Pieza        | Estado               | Detalle                                                                                                                                                                      |
| ------------ | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Backend**  | Refactorizado        | Rust/Axum + SQLx/PostgreSQL: catálogo por categorías, pedidos por `productId`, imágenes WebP/miniaturas, panel admin, rate-limit, migración `0009`. Auditoría API en `tests/`. |
| **Frontend** | Storefront listo    | TanStack Start (React 19 SSR) + Tailwind 4 + Clerk + cliente API tipado. Home, productos, ficha, categorías y carrito implementados; checkout y panel admin pendientes.      |
| **Deploy**   | Sin definir          | Infraestructura de Jenny (Oracle VM + Docker + Caddy, e IONOS/PHP) sirve de referencia ya probada. A cargo de Jorge.                                                         |

## Qué ya trae el backend (no reimplementar)

- **Catálogo** con búsqueda, filtro por categoría visible (slug), ofertas y paginación **en SQL** (`GET /api/products?search=&category=&offers=&page=&page_size=`).
- **Categorías** (una nullable por producto) con orden y visibilidad (`/api/categories`, CRUD admin, `PATCH /api/admin/products/:id/category`). Sin fondos de sesión.
- **Pedidos sin cuenta**: `POST /api/orders` acepta `{ productId, quantity }`, recalcula totales en servidor, es transaccional y guarda snapshots; sin stock ni variantes.
- **Panel admin**: auth propia (PBKDF2-600k + token HMAC-SHA256 con expiración), rate-limit de login (10 fallos/IP/15 min), CRUD de productos, categorías, imágenes (subida multipart, reordenación, alt, miniaturas) y pedidos con estados.
- **Imágenes**: validación por bytes mágicos, límites de peso/dimensión, WebP con pérdida, miniaturas 600 px, reproceso en segundo plano, `Cache-Control: immutable`.
- **Infra**: dinero en céntimos enteros, migraciones versionadas (`sqlx::migrate!`), cabeceras de seguridad (HSTS, nosniff, X-Frame-Options, Referrer-Policy), CORS configurable, compresión gzip/brotli.
- **Tests**: una suite activa contra el API real (`tests/run-all.sh`): `audit-api.py` con 103 comprobaciones.

## Retirado en el refactor de dominio

- Variantes de producto (talla/color/SKU/stock/precio override), serie premium y ficha técnica, sesiones de catálogo con fondo, y tabla local `users` (Clerk gestiona identidades).

## Decisiones pendientes (bloqueantes para avanzar)

| #   | Decisión                                                                                                             | Opciones                                                                                                                                                                                     | Recomendación                                                                                                                                                            | Dueño             |
| --- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| D1  | **Modelo de dominio**: el backend de Jenny es de ropa (tallas, colores, sesiones). ¿Qué vende el minimarket?         | a) Reutilizar tal cual (sesiones→categorías, variantes talla/color opcionales) · b) Adaptar modelo (categorías sí, variantes por peso/volumen/presentación)                                  | **(b) aplicado**: una categoría nullable por producto, sin variantes, sin premium y sin tabla local de usuarios. Migración `0009` + API + frontend + seed actualizados. | Jorge + compañero |
| D2  | **Capa de datos del frontend**: el esqueleto traía Drizzle+Postgres y Clerk, pero el backend expone su propia API | a) Frontend consume la API Rust (BD única) · b) Frontend con BD propia (doble fuente de verdad)                                                                                              | **(a) aplicado**: Drizzle/pg eliminados del frontend; el backend PostgreSQL es la fuente de verdad. Clerk gestiona identidades de cliente; el admin usa el token del backend. | Compañero         |
| D3  | **Moneda y locale**                                                                                                  | MXN / USD / EUR                                                                                                                                                                              | Decidir ya: el backend guarda céntimos (moneda-agnóstico); la moneda se formatea en frontend. Jenny vivió este dolor (F8: EUR en tienda, MXN en panel).                  | Jorge             |
| D4  | **Checkout**                                                                                                         | a) Pedido directo `POST /api/orders` · b) Encargo por WhatsApp (modelo Jenny) · c) Ambos                                                                                                     | **(c)**: pedido directo + botón "enviar por WhatsApp" con el resumen. El backend ya soporta (a); (b) es puro frontend.                                                   | Compañero         |
| D5  | **Hosting**                                                                                                          | a) Oracle Cloud Always Free (ARM) + Docker + Caddy · b) VPS de pago (Hetzner/DO) · c) IONOS (exige port a PHP, no recomendado) · d) PaaS (Render/Fly: ojo con volúmenes para SQLite/uploads) | **(a)** si el tráfico es modesto: Jenny ya tiene el setup probado en `Jenny/deploy/oracle` (compose + Caddy + backups). Subir a (b) cuando haga falta.                   | Jorge             |

## Fases

### Fase 0 — Base del backend ✅ (20 dic 2026)

Port completo del backend de Jenny a `backend/`, suite de tests en `tests/`, scripts locales (`deploy/run-local.sh`, `deploy/generate-hash.py`), `.gitignore` raíz.
**Cierre logrado:** `cargo build --release` verde, auditoría API en verde y smoke test manual: health, login, alta de producto y catálogo público.

### Fase 1 — Decisiones y adaptación de dominio ✅ (22 dic 2026)

Aplicado: migración `0009_simplify_catalog.sql`, categorías en lugar de sesiones, eliminación de variantes/premium/usuarios, backend y frontend refactorizados, seed minimarket y auditoría API con 103 comprobaciones. Queda pendiente D3 (moneda/locale) y D4 (flujo de checkout).

### Fase 2 — Storefront público (compañero) · 2–3 semanas

Home, catálogo con búsqueda/filtro de categoría/ofertas y paginación, ficha de producto (galería, sin variantes), categorías, carrito y checkout (pedido + WhatsApp) pendiente. Ver `TASKLIST-FRONTEND.md`.
**Cierre:** flujo completo compra-demo en local contra el backend real; QA responsive 375/768/1280.

### Fase 3 — Panel de administración (compañero) · 2 semanas

Login, productos (CRUD + publicación + categoría), subida de fotos con progreso y galería, categorías (sin fondos), pedidos. Ver `TASKLIST-FRONTEND.md`.
**Cierre:** desde el panel se puede dar de alta un producto con fotos y publicarlo, y cambiar el estado de un pedido.

### Fase 4 — Integración y QA · 1 semana

Cliente API tipado + TanStack Query, manejo de errores (409/413/415/422), moneda/locale únicos, pruebas de contrato frontend↔API, accesibilidad, estados vacíos/carga/error.
**Cierre:** E2E manual guiado + pruebas automáticas en verde; `bun run build` sin errores.

### Fase 5 — Deploy (Jorge) · 1–2 semanas

Hosting (D5), Dockerfiles (backend + frontend SSR), compose con volúmenes persistentes, HTTPS con dominio, secretos, backups automáticos, CI/CD, runbook. Ver `TASKLIST-DEPLOY.md`.
**Cierre:** dominio público con HTTPS, pedido de prueba real de principio a fin, backup+restore probados.

### Fase 6 — Lanzamiento y post-lanzamiento · continuo

Datos reales (fotos, precios, categorías), orden de prueba con el cliente, hardening pendiente (logout con revocación `jti`, CSP, límites de precio/longitud), monitorización de uptime y disco, analítica/SEO.
**Cierre:** checklist de lanzamiento completado; backlog de mejoras alimentado por uso real.

## Dependencias

```
Fase 0 ──> Fase 1 ──> Fase 2 ──┐
                   └──> Fase 3 ─┼──> Fase 4 ──> Fase 5 ──> Fase 6
                   (D2/D3/D4 cierran antes de Fase 2)
Fase 5 (preparación de infra) puede empezar en paralelo a Fase 2.
```

## Riesgos conocidos

| Riesgo                                       | Impacto                             | Mitigación                                                                                                                                     |
| -------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| SQLite con escrituras concurrentes           | Bloqueos bajo carga                 | `busy_timeout=15s` ya activo; pendiente `journal_mode=WAL` (task B2). Suficiente para minimarket; migrar a Postgres solo con crecimiento real. |
| `main.rs` de ~950 líneas                     | Difícil de mantener/testear         | Task B3: partir en módulos (routes/products, orders, auth, images).                                                                            |
| Contrato API sin tipos compartidos           | Errores 415/JSON en runtime         | Cliente tipado + pruebas de contrato (Fase 4); Jenny ya sufrió el bug del 415 por esto.                                                        |
| Frontend SSR + SQLite en hosting barato      | Pérdida de datos al redeployar      | Volúmenes Docker persistentes verificados en cada deploy (task P3); backups diarios.                                                           |
| El backend es código probado en Jenny (ropa) | Sorpresas al adaptarlo a minimarket | No tocar lo probado sin tests; la suite `tests/` es la red de seguridad.                                                                       |
