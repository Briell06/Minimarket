# Tasklist — Frontend

> Dueño: **compañero** · Stack del esqueleto actual: TanStack Start (React 19 SSR) + TanStack
> Router/Query + Tailwind 4 + radix/shadcn + Biome. Bun como gestor (`bun.lock`).
> Backend: API Rust en `http://localhost:8080` (ver `ROADMAP.md` y `TASKLIST-BACKEND.md`).

## Estado actual

- Esqueleto generador: solo `src/routes/__root.tsx` e `index.tsx` (welcome de TanStack Start).
- El template trae **Clerk** y **Drizzle + Postgres** que el backend de Minimarket **no usa**
  (el backend es SQLite con API propia y auth de admin por token). Hay que decidir su destino (F0).
- Referencia funcional: el frontend de Jenny (`/home/jorge/Desktop/Projects/Jenny/Frontend`) ya
  consume esta misma API y está pulido (subida con progreso, galería, paginación infinita).
  Sirve como **referencia de comportamiento**, no para copiar código (usa Fluent UI; aquí hay Tailwind).

## Decisiones previas (bloqueantes — cerrar con Jorge antes de F1)

- [ ] **D2 — Capa de datos**: consumir la API Rust (recomendado) y quitar `drizzle-orm`, `pg`,
      `drizzle-kit`, `drizzle.config.ts` y `src/db/`. El backend es la fuente de verdad.
- [ ] **D2b — Clerk**: ¿habrá cuentas de cliente? Si no (modelo Jenny: pedidos sin cuenta),
      quitar `@clerk/tanstack-react-start` y el `ClerkProvider`. El admin usa el token del backend.
- [ ] **D3 — Moneda y locale**: única en todo el proyecto (tienda, panel, WhatsApp). Ej.: MXN `es-MX`.
- [ ] **D4 — Checkout**: pedido directo `POST /api/orders` + botón "enviar por WhatsApp" con el
      resumen (modelo Jenny + pedidos reales). Confirmar con el cliente.
- [ ] **D1 — Dominio**: ¿"sesiones" se muestran como "categorías"? ¿variantes con talla/color o
      presentación? Depende de la decisión de dominio del roadmap.

## F0 — Limpieza del esqueleto

- [ ] Quitar lo descartado por D2/D2b (deps + archivos + `ClerkProvider` en `__root.tsx`).
- [ ] Definir cómo se habla con el backend:
  - [ ] Desarrollo: proxy de Vite `/api` y `/uploads` → `http://localhost:8080` (como hace Jenny).
  - [ ] Producción: mismo origen vía reverse proxy (ver `TASKLIST-DEPLOY.md` P4) o `ALLOWED_ORIGINS`.
- [ ] `.env.example` actualizado (ya no hacen falta claves de Clerk si se quitan).
- [ ] `bun run dev` y `bun run build` funcionando tras la limpieza.

**Cierre:** esqueleto mínimo que arranca, sin dependencias muertas, con proxy configurado.

## F1 — Cliente API + estado

- [ ] `src/lib/api.ts`: cliente tipado contra la API real. Endpoints (ver `backend/src/main.rs`
      y `tests/audit-api.py` como especificación viva):
  - Públicos: `GET /api/health`, `GET /api/products` (`search,size,color,session,page,page_size,tier`),
    `GET /api/products/:id`, `GET /api/sessions`, `GET /api/premium`, `POST /api/orders`.
  - Admin (Bearer token): `POST /api/auth/login|logout`,
    `GET|POST /api/admin/products`, `PUT|DELETE /api/admin/products/:id`,
    `PATCH /api/admin/products/:id/session`, `POST /api/admin/products/:id/variants`,
    `PUT|DELETE .../variants/:variant_id`, `POST|PATCH /api/admin/products/:id/images(/:image_id)`,
    `GET|POST /api/admin/images/reprocess`, `GET|POST /api/admin/images/generate-thumbs`,
    `GET|POST /api/admin/sessions`, `PUT|DELETE /api/admin/sessions/:id`,
    `POST|DELETE /api/admin/sessions/:id/background`,
    `GET /api/admin/orders`, `DELETE /api/admin/orders/:id`, `PATCH /api/admin/orders/:id/status`.
  - **Lección de Jenny (bug del 415)**: en `fetch`, el orden importa:
    `{ ...init, headers: { "Content-Type": "application/json", ...init?.headers } }`.
    En subidas multipart **no** poner `Content-Type` (lo pone el navegador).
  - Subidas con **progreso real**: `fetch` no da porcentaje → usar `XMLHttpRequest` (referencia:
    `Jenny/Frontend/src/api.ts`, función `upload`).
  - Errores: el backend devuelve `{ "request": "mensaje" }` (400/404/409/413) o `{"error":...}`
    (401); 422 de Axum es texto plano. Traducir a mensajes legibles.
- [ ] Hooks TanStack Query por recurso (`useProducts`, `useProduct`, `useSessions`, `useOrders`...)
      con invalidaciones correctas tras mutaciones.
- [ ] Token de admin: guardar y adjuntar `Authorization: Bearer ...`; expira en 8 h → manejar 401
      redirigiendo a login. (Jenny lo guarda en `localStorage`; riesgo documentado — ver B2 backend.)
- [ ] Formateo único de moneda/fechas (D3) en un módulo compartido.

**Cierre:** cliente cubierto por pruebas de contrato (F4) contra el backend real en local.

## F2 — Storefront público

- [ ] `/` — home: hero, categorías/sesiones destacadas, premium.
- [ ] `/productos` — catálogo: búsqueda, filtros (categoría, talla/color si aplican), paginación
      ("cargar más" + contador), estado vacío.
- [ ] `/producto/$id` — ficha: galería con carrusel (autoavance, swipe, `prefers-reduced-motion`),
      selector de variante (cambia imagen principal), precio, añadir al carrito.
- [ ] `/carrito` — líneas editables (cantidad), total recalculado **en servidor al confirmar**
      (el total del cliente es orientativo).
- [ ] `/checkout` — formulario (nombre, teléfono, dirección, notas) → `POST /api/orders` →
      pantalla de confirmación + botón WhatsApp con el resumen (D4). Manejar 400 (stock/validación)
      con mensajes concretos.
- [ ] Imágenes: usar `thumbUrl` en tarjetas/carrito cuando exista (evita bajar la foto completa).

**Cierre:** compra demo completa en local contra el backend real; QA responsive 375/768/1280.

## F3 — Panel de administración

- [ ] `/admin/login` — `POST /api/auth/login`; error legible en 401; rate-limit visible si aparece.
- [ ] Layout admin con guardia de token (redirige a login si 401).
- [ ] `/admin/productos` — listado (borrador/publicado), crear/editar (nombre, descripción, precio,
      slug, premium), publicar/despublicar, eliminar con confirmación. Nombre duplicado → 409 con
      mensaje claro (mostrarlo).
- [ ] Variantes — generar combinaciones talla×color con un botón, precio base + override por
      variante, sku opcional, activar/desactivar, eliminar. (Referencia: `VariantsEditor.tsx` de
      Jenny, incluido su bug F13: resincronizar con el servidor.)
- [ ] Fotos — subida múltiple con **barra de progreso real**, drag & drop, galería reordenable
      (sortOrder), portada, texto alternativo, fotos por variante; botones de miniaturas/reproceso
      según decisión B4 del backend.
- [ ] `/admin/categorias` (sesiones) — CRUD, orden, visible/oculto, subir/borrar fondo.
- [ ] `/admin/pedidos` — listado con estados, cambiar estado, eliminar; fecha/hora en locale único.

**Cierre:** desde el panel: crear producto con 3 fotos → publicarlo → aparece en la tienda →
cambiar estado de un pedido. Todo con feedback de error legible.

## F4 — Calidad, pruebas y build

- [ ] Pruebas de contrato del cliente contra el backend real (portar/adaptar los `test-*.mjs` de
      `tests/`: 415, galería, paginación, dinero). `run-all.sh` las recoge automáticamente cuando
      exista `frontend/src/api.ts`.
- [ ] Pruebas de componentes/rutas críticas (Vitest + Testing Library): carrito, checkout, guards.
- [ ] `bun run check` (Biome) y `bun run build` sin errores; revisar tamaño de bundle.
- [ ] QA visual: 375, 768, 1280 y pantalla grande; estados vacío/carga/error en cada vista;
      navegación por teclado y alt en imágenes.
- [ ] SEO básico (TanStack Start permite meta por ruta): título, description, OG image.

**Cierre:** pipeline local verde (check + build + tests) y revisión visual firmada por el equipo.

## F5 — Integración con deploy (con Jorge)

- [ ] Verificar en staging: mismo origen (proxy) o CORS configurado; `PUBLIC_SCHEME`/URLs absolutas
      de imágenes correctas tras HTTPS (mixed content — ya mordió a Jenny, C1 de su auditoría).
- [ ] Variables de entorno del frontend documentadas en `.env.example`.
