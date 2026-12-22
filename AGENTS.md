# AGENTS.md — Boommarket (Mini-Market E-Commerce)

This file gives AI agents context about **Boommarket**, a Mini-Market E-Commerce project: what's built, what's planned, and the conventions to follow.

---

## Project Status

This is a **production product** (not a learning project). It is **partially implemented**.

- **Backend** (Rust/Axum): Substantially built — product catalog, categories, images, orders, admin API, rate limiting, security headers. Uses **PostgreSQL** via SQLx.
- **Frontend** (Tanstack Start): Storefront implemented — home, categories, product listing, product detail, cart with Zustand/localStorage persistence, typed server functions for the API, and per-route SEO (canonical, OG/Twitter, JSON-LD, robots.txt, dynamic sitemap.xml). Checkout and admin studio UI are still pending.
- **Database**: Backend owns the schema and has 9 migrations. Final tables are `products`, `categories`, `product_images`, `orders`, and `order_items`. The frontend has no ORM/DB access — it talks to the Rust API directly.

---

## Tech Stack

| Layer              | Technology                                        | Notes                                                                     |
| ------------------ | ------------------------------------------------- | ------------------------------------------------------------------------- |
| Frontend framework | Tanstack Start (React 19)                         | SSR enabled, View Transitions on                                          |
| Router             | Tanstack Router                                   | File-based routes in `frontend/src/routes/`                               |
| Data fetching      | Tanstack Query                                    | Provider in `frontend/src/integrations/tanstack-query/`                   |
| Forms              | Tanstack Forms (`@tanstack/react-form`)           | Installed                                                                 |
| Validation         | Zod                                               | Shared API schemas in `frontend/src/lib/api-types.ts`                     |
| UI                 | Shadcn UI + Tailwind CSS v4                       | Components in `frontend/src/components/ui/`                               |
| Client state       | Zustand                                           | Product-keyed cart persisted in localStorage (`cart-store.ts`)            |
| Auth (frontend)    | Clerk                                             | Provider wraps app; identities are managed by Clerk                       |
| Backend            | Rust + Axum                                       | `backend/src/main.rs`, crate name `jenny-api`                             |
| Backend auth       | Custom password + HMAC token                      | NOT Clerk on backend; `ADMIN_PASSWORD_HASH` + `AUTH_SIGNING_KEY` env vars |
| Database access    | sqlx (backend only)                               | Frontend consumes the Rust API; no ORM in the frontend                    |
| Database           | PostgreSQL (backend dev and production)           | Backend migrations in `backend/migrations/` are PostgreSQL SQL            |
| Styling            | Tailwind CSS v4                                   | Via `@tailwindcss/vite`                                                   |
| Lint/format        | Biome                                             | `bun run check`, `bun run lint`, `bun run format`                         |
| Runtime            | Bun (frontend), Rust stable                       | `frontend/bun.lock`, `backend/Cargo.toml`                                 |

---

## Directory Structure

```
Minimarket/
├── project-scope.md          # Product scope & domain decisions
├── tech-stack.md             # Tech stack reference
├── implementation-plan.md    # Legacy phased plan
├── ROADMAP.md                # Roadmap and decisions
├── AGENTS.md                 # This file
├── Context.md                # Additional implementation context
├── backend/
│   ├── Cargo.toml            # jenny-api, Axum, sqlx (postgres), uuid, chrono, hmac, pbkdf2
│   ├── src/
│   │   ├── main.rs           # Router, middleware, static serving
│   │   ├── handlers.rs       # Catalog, admin, orders and image handlers
│   │   ├── models.rs         # Row/view/input types and helpers
│   │   ├── db.rs             # Product views, categories, order items, catalog filter
│   │   ├── auth.rs           # Admin login/logout
│   │   └── imagen.rs         # Upload optimization and thumbnails
│   └── migrations/           # 0001_init → 0009_simplify_catalog (PostgreSQL)
├── deploy/
│   ├── seed-dummy-data.sql   # Minimarket demo catalog and orders
│   ├── run-local.sh          # Local backend runner
│   └── generate-hash.py      # PBKDF2 admin password hash generator
├── tests/
│   ├── audit-api.py          # Active API audit suite
│   └── run-all.sh            # Fresh-DB test runner
└── frontend/
    ├── package.json          # Tanstack Start, Clerk, Tanstack Query/Forms/Router, Zod, Shadcn UI
    ├── vite.config.ts        # Vite + Tanstack Start plugin + Tailwind + Nitro
    ├── tsr.config.json       # Tanstack Router config
    └── src/
        ├── start.ts          # Tanstack Start instance (Clerk + CSRF middleware)
        ├── router.tsx        # Router with View Transitions + SSR query integration
        ├── routeTree.gen.ts  # Generated route tree (do not edit)
        ├── styles.css        # Global CSS and Boommarket theme tokens
        ├── lib/
        │   ├── api.ts        # Typed client for the Rust API
        │   ├── api-types.ts  # Zod schemas and shared types
        │   ├── api-filters.ts # Filter normalization and query-string builder
        │   ├── product-search.ts # Storefront search params
        │   ├── cart-store.ts # Zustand cart persisted in localStorage (v2)
        │   ├── queries.ts    # TanStack Query public + admin hooks
        │   └── server-functions.ts # TanStack Start server functions
        ├── integrations/
        │   ├── clerk/        # ClerkProvider, appearance, HeaderUser
        │   └── tanstack-query/
        ├── components/
        │   ├── navbar.tsx, footer.tsx, hero-search.tsx
        │   └── ui/           # Shadcn UI primitives
        └── routes/
            ├── __root.tsx
            ├── index.tsx
            ├── productos.tsx
            ├── producto.$id.tsx
            ├── categorias.tsx
            └── carrito.tsx
```

---

## What's Already Implemented

### Backend (Rust/Axum)

**Public API:**

- `GET /api/health` — health check
- `GET /api/products` — list with `search`, `category` (slug, visible categories only), `offers`, pagination (`page`, `page_size`)
- `GET /api/products/:id` — published product with images and `categoryId`
- `GET /api/categories` — visible categories with published product counts
- `POST /api/orders` — create order with customer details and `{ productId, quantity }` lines; totals in cents
- `POST /api/auth/login` — admin password login with rate limiting (10 fails / 15 min)
- `POST /api/auth/logout`

**Admin API (Bearer HMAC token):**

- `GET/POST /api/admin/products` — list/create products
- `PUT/DELETE /api/admin/products/:id`
- `PATCH /api/admin/products/:id/category` — assign/unassign one category
- `POST/PATCH /api/admin/products/:id/images` + `DELETE/PATCH /api/admin/products/:id/images/:image_id`
- `GET/POST /api/admin/images/generate-thumbs` + `GET/POST /api/admin/images/reprocess`
- `GET/POST /api/admin/categories` — list/create categories
- `PUT/DELETE /api/admin/categories/:id`
- `GET /api/admin/orders` + `DELETE /api/admin/orders/:id` + `PATCH /api/admin/orders/:id/status`

**Removed from the schema/API (migration `0009`):**

- Product variants, premium series/details, catalog sessions/backgrounds, and the local `users` table.
- Category assignment is one category per product (`products.category_id`, nullable).

**Security:**

- Rate limiting on login (IP-based, 15-min window)
- Security headers: `nosniff`, `SAMEORIGIN`, `strict-origin-when-cross-origin`, `HSTS`
- CORS with configurable `ALLOWED_ORIGINS` (defaults to `http://localhost:3000`)
- Image validation: magic bytes (JPG/PNG/WebP), max 5 MB, max 12000 px side, 40 MP total
- Money stored in cents (integers), not floats

### Frontend (Tanstack Start)

- ClerkProvider wrapping the app (frontend-only identity management)
- Tanstack Query client provider + typed API client and server functions for public and admin endpoints
- Routes: home, `/productos`, `/producto/$id`, `/categorias`, `/carrito`
- Homepage category tiles link to seeded category slugs (`frutas-y-verduras`, `panaderia`, `despensa`)
- Storefront search, category filtering, offers filter, infinite product pagination
- Product cards and product detail add products directly to the cart (no variants/stock)
- Cart store is product-keyed, persisted in localStorage (v2; v1 carts are discarded on migration)
- Tanstack Router with typed `defaultViewTransition` (pathname changes only, forward/back) and `scrollRestoration: true`
- CSRF middleware + Clerk middleware on server functions
- No ORM or direct database access — frontend reads/writes through the Rust API
- Checkout and admin studio UI are not yet built; frontend SEO (meta/OG/Twitter, canonical, JSON-LD, robots.txt, sitemap.xml, favicon/manifest) is implemented.

---

## Conventions & Rules

### Documentation & Library References (always)

- **Always use the context7 MCP** to fetch up-to-date documentation whenever you work with a library, framework, SDK, API, CLI tool, or cloud service — even well-known ones (Axum, sqlx, Tokio, React, TanStack, Tailwind, Clerk, etc.).
- **Do NOT rely on training data** for library APIs, options, defaults, versions, or supported features. Training data may be out of date; verify against current docs first.
- This applies to: API syntax, configuration, version upgrades/migrations, porting between libraries/platforms, library-specific debugging, setup instructions, and CLI usage.
- Prefer context7 over web search for library docs. If context7 has no match or errors, say what you did not check.
- Skip context7 only for: general programming concepts, core language syntax, refactoring/reviewing code that uses only APIs already present in that code, and small helpers needing no library APIs.

### Backend

- Money: always in **cents (integers)**. Never use floats for currency.
- Slugs: ASCII-only, accented chars transliterated (`ñ`→`n`, `á`→`a`, etc.), unique for products with numeric suffix.
- Admin auth: `Bearer <token>` HMAC token from `/api/auth/login`. Token valid 8 hours.
- All admin routes check `is_admin()` via Authorization header.
- Image uploads: validate by file **bytes** (magic bytes), not client-declared content type.
- Migrations are numbered sequentially in `backend/migrations/`; never edit an applied migration. Add a new one.
- Error responses: JSON `{ "request": "message" }` with appropriate status codes.
- Public category filtering uses category slug; admin assignment uses category ID.
- Orders snapshot product name and price in `order_items` (no foreign key to products).

### Frontend

- **Language: Spanish** for all UI copy, labels, buttons, and messages. Code, identifiers, and API fields stay in English.
- Styling: Tailwind CSS via `cn()` helper (`clsx` + `tailwind-merge`).
- Colors: use the **Boommarket palette** (see "Brand & Design" in `project-scope.md`) — primary `#373D20`, accent CTA around `#AB6221`/theme token, background `#F4E9D7`, etc. Don't invent off-palette colors.
- Forms: Use **Tanstack Forms** + Zod (not React Hook Form).
- Auth: Clerk via `@clerk/tanstack-react-start` for storefront identities. Backend admin auth is separate HMAC.
- Routes: File-based in `frontend/src/routes/`. Use `createFileRoute`. Never edit `routeTree.gen.ts` manually; regenerate with `bun run build`.
- View Transitions: typed router transitions on pathname changes (forward/back), shared product elements, gallery/add-to-cart interaction types, and reduced-motion fallbacks in `styles.css`.
- Lint/format: Biome (`bun run check`, `bun run lint`, `bun run format`). Run Biome on touched files; the repo has pre-existing diagnostics in untouched UI primitives.
- Product pages: no variants, stock badges, or premium UI. Cart items are keyed by `productId`.

### Reference Images

- The `images/` folder holds reference material (color references, placeholders, inspiration). It is **gitignored** — local only, never committed. Don't reference these as production assets; they're design references only.

### Database

- PostgreSQL is the single source of truth for both local dev and production (IONOS), accessed only by the Rust backend through SQLx.
- Clerk manages user identities on the frontend; the backend has no `users` table and does not persist roles.
- Categories are one per product (`products.category_id`, nullable, `ON DELETE SET NULL`).
- Products have `original_price_cents` (nullable discount price) and `base_price_cents`.
- Migration `0009_simplify_catalog.sql` is intentionally destructive: it clears products and removes `product_variants`, `product_premium`, `catalog_sessions`, and `users`. Existing orders are preserved without variant columns.
- Seed data lives in `deploy/seed-dummy-data.sql` and is run manually after migrations.

---

## Gaps vs. Project Scope

| Scope Item                      | Status                                                               |
| ------------------------------- | -------------------------------------------------------------------- |
| PostgreSQL                      | ✅ Backend uses PostgreSQL via SQLx                                  |
| Clerk on backend                | ❌ Custom password auth on backend; Clerk only on frontend           |
| User roles (admin/customer)     | ❌ No local users table; Clerk handles identities                    |
| `original_price` on products    | ✅ `original_price_cents` in schema + API                            |
| Cart (Zustand + localStorage)   | ✅ Product-keyed cart with v2 persistence                            |
| Product listing/detail pages    | ✅ Implemented without variants/premium                              |
| Categories                      | ✅ Public page, category filter, admin API                           |
| Checkout / WhatsApp flow        | ❌ Cart page exists; order submission and `wa.me` link missing       |
| Admin Studio UI                 | ❌ Backend API exists; frontend admin UI missing                     |
| SEO (SSR meta tags, sitemap)    | ✅ Per-route meta/canonical/OG/Twitter, JSON-LD, robots.txt, dynamic sitemap, favicon and manifest (`VITE_SITE_URL`) |
| Image optimization              | ✅ Backend validates/optimizes; admin upload UI missing              |
| Docker deploy                   | ❌ No Dockerfile yet                                                 |
| Render preview deploy           | ❌ Not configured                                                    |
| Automated API audit             | ✅ `tests/audit-api.py` (103 checks)                                 |

---

## Immediate Next Steps

1. Build checkout flow with `POST /api/orders` + WhatsApp summary link.
2. Build admin studio UI (login, products, categories, images, orders).
3. Connect Clerk JWT verification to backend admin endpoints (replacing custom HMAC long-term).
4. Finish remaining image optimization on frontend (responsive sizes/srcset).
5. Dockerfile + Render preview + IONOS production deploy.

## Useful Commands

```bash
# Backend
cargo check --manifest-path backend/Cargo.toml --all-targets
cargo clippy --manifest-path backend/Cargo.toml -- -D warnings
cargo test --manifest-path backend/Cargo.toml

# Frontend
cd frontend && bun run build
cd frontend && bunx tsc --noEmit
cd frontend && bunx biome check <changed-files>

# Seed (after migration 0009)
psql "$DATABASE_URL" -f deploy/seed-dummy-data.sql
```
