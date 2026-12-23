# Context.md — Mini-Market E-Commerce

Implementation context for developers and AI agents working on this project.

---

## 1. Project Vision

A professional e-commerce mini-market selling groceries, food, household goods, and more. Customers browse products, add them to the cart, and complete purchases via WhatsApp. Admins manage products, categories, images, and orders through a studio app (API exists; UI pending). Production deployment is planned on IONOS (Docker), with a Render preview for customer demos.

---

## 2. Domain Decisions

- **Identity**: Clerk manages customer identities on the frontend. The backend does **not** store a `users` table or roles. The admin studio uses the backend's separate password + HMAC auth for now.
- **Catalog**: A product belongs to zero or one category (`products.category_id`, nullable). There are no product variants, no size/color/SKU/stock fields, and no premium series.
- **Checkout**: WhatsApp only — pre-filled `wa.me/...?text=...` message link with cart info. No payment gateway and no payment/order table changes planned yet.
- **Cart**: Persisted in `localStorage` through Zustand. Items are keyed by `productId`; the store version is 2 and old variant-based carts are discarded.
- **Inventory**: Not tracked in the customer app or backend. Stock is not a product field.
- **Order management**: Admin orders API exists (list, delete, update status); there is no customer order history page.
- **Security**: Backend rate limiting, HMAC admin tokens, CORS configuration, security headers, and image byte validation.
- **Deployment**: Docker to IONOS (prod), Render (preview). Not configured yet.
- **Error handling**: Product not found, API errors, empty states, and network errors handled in storefront.
- **Analytics**: Not needed for now.
- **SEO**: SSR per-route meta tags, canonical URLs, Open Graph/Twitter cards, JSON-LD (`WebSite`, `OnlineStore`, `Product`, `BreadcrumbList`, `CollectionPage`, `ItemList`), `robots.txt`, dynamic `sitemap.xml`, favicon and web manifest implemented. Set `VITE_SITE_URL` for production canonical/OG URLs.
- **Images**: Backend validates and optimizes uploads to WebP/JPEG and creates thumbnails; admin upload UI is pending.

---

## 3. Data Model (current)

### Categories

- `id`, `slug` (unique), `name`, `description`, `sort_order`, `visible`, `created_at`, `updated_at`
- Public list returns only visible categories and counts only published products.
- Deleting a category sets `products.category_id = NULL`.

### Products

- `id`, `slug` (unique), `name`, `description`, `base_price_cents`, `original_price_cents` (nullable discount price), `published`, `category_id` (nullable FK), `created_at`, `updated_at`
- Images live in `product_images`: `id`, `product_id`, `blob_key`, `content_type`, `size_bytes`, `sort_order`, `alt_text`
- No `variants`, `is_premium`, `premium_rank`, or `session_id`.

### Orders

- `id`, `status`, `customer_name`, `customer_phone`, `delivery_address`, `notes`, `total_cents`, `created_at`, `updated_at`
- Statuses: `Pending`, `Confirmed`, `Preparing`, `Shipped`, `Delivered`, `Cancelled`.

### Order Items

- `id`, `order_id`, `product_id` (snapshot reference, no FK), `product_name_snapshot`, `unit_price_cents`, `quantity`, `line_total_cents`, `sort_order`
- No variant, size, or color columns.

### Removed by migration `0009`

- `product_variants`, `product_premium`, `catalog_sessions`, `users`
- Product columns `is_premium`, `premium_rank`, `session_id`
- `product_images.variant_id`
- `order_items.variant_id`, `size_snapshot`, `color_snapshot`

---

## 4. Current Implementation State

### Backend (`backend/`) — catalog, categories, images, orders, admin API

**Stack**: Rust, Axum, sqlx (PostgreSQL), uuid, chrono, hmac/pbkdf2, tower-http (CORS, security headers, static files, compression).

**Public API:**

- `GET /api/health`
- `GET /api/products` — `search`, `category` (slug, visible only), `offers`, `page`, `page_size`
- `GET /api/products/:id` — published product with images and `categoryId`
- `GET /api/categories` — visible categories with published product counts
- `GET /api/exchange-rate` — `{ usdToCup, updatedAt }`, USD→CUP rate set by the admin (`null` = show USD only)
- `POST /api/orders` — customer details + `items: [{ productId, quantity }]`; prices resolved server-side and totals stored in cents
- `POST /api/auth/login` — admin password login, IP rate limit (10 fails / 15 min)
- `POST /api/auth/logout` — stateless no-op

**Admin API (`Authorization: Bearer <token>`):**

- `GET/POST /api/admin/products`, `PUT/DELETE /api/admin/products/:id`
- `PATCH /api/admin/products/:id/category`
- `POST/PATCH /api/admin/products/:id/images`, `DELETE/PATCH /api/admin/products/:id/images/:image_id`
- `GET/POST /api/admin/images/generate-thumbs`, `GET/POST /api/admin/images/reprocess`
- `GET/POST /api/admin/categories`, `PUT/DELETE /api/admin/categories/:id`
- `GET /api/admin/orders`, `DELETE /api/admin/orders/:id`, `PATCH /api/admin/orders/:id/status`
- `PUT /api/admin/exchange-rate` — `{ usdToCup: number | null }`

**What is gone:** `/api/premium`, `/api/sessions`, all variant endpoints, session background endpoints, premium sheet fields, users persistence.

**Operational notes:**

- Migrations run automatically at backend startup (`sqlx::migrate!`).
- `0009_simplify_catalog.sql` is destructive and clears all products. Back up before deploying.
- `deploy/seed-dummy-data.sql` is manual and idempotent: 6 categories, 40 products (36 published), 2 demo orders; it replaces only known legacy seed orders.
- Old product upload files are not removed by SQL migrations.

### Frontend (`frontend/`) — storefront implemented

**Stack**: Tanstack Start, Tanstack Router, Tanstack Query, Tanstack Forms, Clerk, Shadcn UI, Tailwind v4, Zod, Zustand, Biome.

**Implemented routes:**

- `/` — home with hero search, category tiles linking to category slugs, offers CTA
- `/productos` — catalog with search, category filter, offers, infinite pagination, empty/error states
- `/producto/$id` — product gallery, direct add-to-cart, price/discount display; no variants or premium
- `/categorias` — visible categories with product counts and links to filtered catalog
- `/carrito` — editable product quantities, totals, clear cart; checkout not implemented

**Client/data layer:**

- `lib/api.ts` typed Rust API client (Zod contract parsing)
- `lib/api-types.ts` schemas/types: products, categories, images, orders, filters, inputs
- `lib/queries.ts` TanStack Query hooks and invalidation for public + admin endpoints
- `lib/server-functions.ts` TanStack Start server functions
- `lib/cart-store.ts` Zustand v2 persistence keyed by `productId`
- `lib/product-search.ts` / `lib/api-filters.ts` search params and query-string generation

**Still missing:** checkout flow (`POST /api/orders` + WhatsApp link), admin studio UI, image upload UI.

---

## 5. Key Files to Know

| File                                                 | Purpose                                                     |
| ---------------------------------------------------- | ----------------------------------------------------------- |
| `backend/migrations/0009_simplify_catalog.sql`       | Destructive catalog cleanup and categories introduction     |
| `backend/src/main.rs`                                | Router, middleware, static serving                          |
| `backend/src/handlers.rs`                            | Public catalog, orders, admin CRUD, image handlers          |
| `backend/src/db.rs`                                  | Product views, category queries, order items, catalog SQL   |
| `backend/src/models.rs`                              | Rows, views, inputs, helpers                                |
| `deploy/seed-dummy-data.sql`                         | Minimarket demo catalog/orders                              |
| `tests/audit-api.py`                                 | Active API contract audit (103 checks)                      |
| `frontend/src/lib/api-types.ts`                      | Frontend Zod schemas/types                                  |
| `frontend/src/lib/api.ts`                            | Typed API client                                            |
| `frontend/src/lib/queries.ts`                        | Query options and hooks                                    |
| `frontend/src/lib/cart-store.ts`                     | Product-keyed Zustand cart                                  |
| `frontend/src/routes/categorias.tsx`                 | Categories page                                             |
| `frontend/src/routes/productos.tsx`                  | Product catalog                                             |
| `frontend/src/routes/producto.$id.tsx`               | Product detail                                              |
| `frontend/src/routes/carrito.tsx`                    | Cart page                                                   |
| `frontend/src/routeTree.gen.ts`                      | Generated route tree (regenerate with `bun run build`)      |

---

## 6. Conventions to Follow

### Naming

- Use `original_price_cents` for discount pricing; `base_price_cents` for sale price.
- Money is always in cents (integers) in DB; API returns decimal currency values for display.
- Slugs are ASCII, lowercase, hyphenated, unique.

### Frontend

- UI copy in Spanish; code/API identifiers in English.
- Forms: Tanstack Forms + Zod.
- Styling: Tailwind via `cn()` helper and Boommarket palette.
- Auth: Clerk `Show`/`SignInButton`/`UserButton` for storefront identity; no backend user table.
- Routes: file-based, `createFileRoute`; never edit `routeTree.gen.ts`.
- State: Zustand cart persisted in localStorage, keyed by `productId`.
- Public category filter uses category slug (`?category=panaderia`).

### Backend

- Admin routes check `is_admin()` via Bearer token.
- Public catalog requires no auth.
- Errors: JSON `{ "request": "message" }`.
- Images: validate by magic bytes, optimize on upload, serve from `/uploads` with immutable cache.
- Categories: public list counts only published products; hidden categories cannot be used to filter public products.
- Orders: resolve product existence/published/price in the transaction; snapshot data into `order_items`.

### Git / Workflow

- Branch strategy: `main`, `develop`, `feature/*`.
- Commit messages: conventional commits (`feat:`, `fix:`, `chore:`, `docs:`).

---

## 7. Environment Variables

### Backend

- `DATABASE_URL` — PostgreSQL connection string
- `ADMIN_PASSWORD_HASH` — PBKDF2 hash of admin password
- `AUTH_SIGNING_KEY` — HMAC signing key for admin tokens
- `UPLOADS_DIR` — directory for uploaded images (default: `uploads`)
- `FRONTEND_DIR` — path to built frontend static files
- `PORT` — server port (default: 8080)
- `ALLOWED_ORIGINS` — comma-separated CORS origins
- `PUBLIC_SCHEME` — `http` or `https` for public URLs
- `RUST_LOG` — logging level

### Frontend

- `API_BASE_URL` — URL of the Rust API used by server functions (default: `http://localhost:8080/api`)
- `VITE_SITE_URL` — public origin used for canonical URLs, Open Graph, sitemap and robots (default: `http://localhost:3000`; set to production URL)
- Clerk keys: `VITE_CLERK_PUBLISHABLE_KEY` / Clerk secret key for server runtime.

---

## 8. Verification Commands

```bash
# Backend
cargo check --manifest-path backend/Cargo.toml --all-targets
cargo clippy --manifest-path backend/Cargo.toml -- -D warnings
cargo test --manifest-path backend/Cargo.toml

# Frontend
cd frontend && bun run build
cd frontend && bunx tsc --noEmit
cd frontend && bunx biome check <changed-files>

# API audit (fresh DB + server on PORT=8099)
AUDIT_BASE="http://127.0.0.1:8099" python3 tests/audit-api.py
```

---

## 9. Open Questions / Decisions Pending

- Will the admin studio be a separate app or admin routes within the same frontend?
- When should backend admin auth move from custom HMAC to Clerk JWT / Clerk roles?
- WhatsApp message format: full cart item list or order reference ID? (URL length limits)
- Frontend image optimization strategy?
- Docker base image and deploy pipeline for Rust backend + Tanstack Start frontend?
