# Tasklist — Frontend

> Stack: TanStack Start (React 19 SSR) + TanStack Router/Query + Tailwind 4 + radix/shadcn + Biome.
> Gestor: Bun (`bun.lock`). Backend: API Rust en `http://localhost:8080` (ver `AGENTS.md` y `Context.md`).

## Estado actual (22 dic 2026)

- Storefront implementado en `frontend/src/routes/`:
  - `/` — home con hero, búsqueda y categorías destacadas.
  - `/productos` — catálogo con búsqueda, filtro por categoría (slug), ofertas y paginación infinita.
  - `/producto/$id` — ficha con galería, precio/descuento y añadir al carrito directo.
  - `/categorias` — categorías visibles con conteo de productos publicados.
  - `/carrito` — cantidades editables, total y vaciar carrito.
- Datos: cliente API tipado (`src/lib/api.ts`), esquemas Zod (`src/lib/api-types.ts`), hooks TanStack Query (`src/lib/queries.ts`) y server functions (`src/lib/server-functions.ts`).
- Carrito: Zustand persistido en localStorage, versión 2, clave por `productId`; los carritos v1 se descartan.
- Contrato actual: sin variantes, sin sesiones, sin premium, sin tabla local de usuarios. Categorías: una por producto.
- Clerk sigue integrado en el frontend para identidad de clientes; el panel admin usará el login HMAC del backend.
- `routeTree.gen.ts` se regenera con `bun run build`.

## Decisiones cerradas

- [x] **D1 — Dominio**: categorías con una categoría por producto; sin variantes de talla/color ni premium.
- [x] **D2 — Capa de datos**: consumir la API Rust; sin ORM ni acceso directo a PostgreSQL.
- [x] **D2b — Clerk**: checkout sin cuenta. Clerk se mantiene como identidad opcional (header y precarga del nombre en el formulario de pedido); no se exige login para comprar por WhatsApp.
- [x] **D3 — Moneda y locale**: precios guardados en USD; tienda y WhatsApp muestran CUP con la tasa que fija el admin en `/admin/tasa` (tabla `store_settings`) y USD de referencia; sin tasa, solo USD.
- [ ] **D4 — Checkout**: confirmar pedido directo `POST /api/orders` + resumen por WhatsApp.

## F1 — Cliente API + estado (hecho en su mayor parte)

- [x] Cliente tipado contra la API real (`src/lib/api.ts`).
- [x] Contratos Zod para productos, categorías, imágenes, pedidos y filtros.
- [x] Hooks de catálogo: `useProducts`, `useSuspenseProducts`, `useProduct`, `useSuspenseProduct`, `useCategories`, `useSuspenseCategories`.
- [x] Hooks admin CRUD para productos, categorías, imágenes y pedidos.
- [x] Filtros normalizados por `search`, `category`, `offers`, `page`, `pageSize`.
- [x] Formateo de precio compartido en `src/lib/format.ts`.
- [ ] Confirmar y completar el manejo global de 401 en el panel admin (cuando exista UI).

## F2 — Storefront público

- [x] `/productos` con búsqueda, filtro de categoría, ofertas, paginación y estados vacío/error.
- [x] `/producto/$id` con galería, oferta, cantidad y añadir al carrito.
- [x] `/categorias` con enlaces al catálogo filtrado por slug.
- [x] Home con enlaces a categorías y ofertas.
- [x] Carrito editable con Zustand + localStorage.
- [ ] `/checkout`: formulario de cliente, `POST /api/orders`, confirmación y enlace `wa.me` con resumen.
- [ ] Revisar imágenes/`thumbUrl` y optimización frontend.
- [x] SEO completo por ruta: meta, canonical, Open Graph/Twitter, JSON-LD, `robots.txt`, `sitemap.xml` dinámico, favicon y manifest (`VITE_SITE_URL`).

## F3 — Panel de administración (pendiente)

- [x] `/admin` (login) con `POST /api/auth/login` y feedback de rate limit. Sin enlaces desde la tienda; `noindex` y `Disallow: /admin`.
- [x] Guardia de token (sessionStorage) y vuelta al login en 401.
- [x] `/admin/productos` — CRUD con publicación, categoría, imágenes (subida, orden, alt) y eliminación.
- [x] `/admin/categorias` — CRUD, orden, visibilidad; sin fondo de sesión.
- [ ] `/admin/pedidos` — listado, cambio de estado y eliminación.

## F4 — Calidad, pruebas y build

- [x] `bunx tsc --noEmit` y `bun run build` funcionando.
- [x] `routeTree.gen.ts` regenerado tras eliminar `/sesiones` y añadir `/categorias`.
- [ ] Añadir pruebas de componentes/rutas críticas (carrito, checkout, guards).
- [ ] Revisar `bun run check` global: quedan diagnósticos previos en componentes UI no tocados.
- [ ] QA visual responsive (375, 768, 1280) de las rutas actuales.
- [ ] Pruebas de contrato del cliente si se decide reintroducirlas.

## F5 — Integración con deploy (con Jorge)

- [ ] Verificar en staging: mismo origen (proxy) o CORS configurado; URLs de imágenes correctas tras HTTPS.
- [ ] Documentar variables de entorno del frontend.

## Referencias

- API viva: `tests/audit-api.py` contra backend real.
- Datos demo: `deploy/seed-dummy-data.sql`.
- Contexto de proyecto: `AGENTS.md` y `Context.md`.
