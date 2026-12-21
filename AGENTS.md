# AGENTS.md — Boommarket (Mini-Market E-Commerce)

This file gives AI agents context about **Boommarket**, a Mini-Market E-Commerce project: what's built, what's planned, and the conventions to follow.

---

## Project Status

This is a **production product** (not a learning project). It is **partially implemented**.

- **Backend** (Rust/Axum): Substantially built — product catalog, variants, images, sessions, orders, admin API, rate limiting, security headers. Uses **SQLite** locally (scope says PostgreSQL for production on IONOS).
- **Frontend** (Tanstack Start): Scaffolded only. Clerk provider, Tanstack Query, Tanstack Router (View Transitions on), Shadcn UI components exist, but no e-commerce pages, cart, or checkout yet.
- **Database**: Backend has 6 migrations (products, variants, images, orders, premium, sessions). Frontend `src/db/schema.ts` only has a placeholder `todos` table.

---

## Tech Stack

| Layer              | Technology                                        | Notes                                                                     |
| ------------------ | ------------------------------------------------- | ------------------------------------------------------------------------- |
| Frontend framework | Tanstack Start (React 19)                         | SSR enabled, View Transitions on                                          |
| Router             | Tanstack Router                                   | File-based routes in `frontend/src/routes/`                               |
| Data fetching      | Tanstack Query                                    | Provider in `frontend/src/integrations/tanstack-query/`                   |
| Forms              | Tanstack Forms (`@tanstack/react-form`)           | Installed, not yet used                                                   |
| Validation         | Zod                                               | Installed                                                                 |
| UI                 | Shadcn UI + Tailwind CSS v4                       | Components in `frontend/src/components/ui/`                               |
| Auth (frontend)    | Clerk                                             | Provider wraps app; `header-user.tsx` has SignInButton/UserButton         |
| Backend            | Rust + Axum                                       | `backend/src/main.rs`, crate name `jenny-api`                             |
| Backend auth       | Custom password + HMAC token                      | NOT Clerk on backend; `ADMIN_PASSWORD_HASH` + `AUTH_SIGNING_KEY` env vars |
| ORM                | Drizzle (frontend), sqlx (backend)                | Mismatch — frontend schema is placeholder                                 |
| Database           | SQLite (backend dev), Postgreplanned (production) | Backend migrations use SQLite                                             |
| Styling            | Tailwind CSS v4                                   | Via `@tailwindcss/vite`                                                   |
| Lint/format        | Biome                                             | `pnpm check`, `pnpm lint`, `pnpm format`                                  |
| Runtime            | Bun (frontend lockfile), Rust stable              | `frontend/bun.lock`, `backend/Cargo.toml`                                 |

---

## Directory Structure

```
Minimarket/
├── project-scope.md          # Product scope & domain decisions
├── tech-stack.md             # Tech stack reference
├── implementation-plan.md    # Phased task breakdown
├── AGENTS.md                 # This file
├── Context.md                # Additional implementation context
├── backend/
│   ├── Cargo.toml            # jenny-api, Axum, sqlx (sqlite), uuid, chrono, hmac, pbkdf2
│   ├── src/main.rs           # Full Axum API (773 lines)
│   └── migrations/           # 0001_init → 0006_session_background (SQLite)
├── frontend/
│   ├── package.json          # Tanstack Start, Clerk, Tanstack Query/Forms/Router, Zod, Shadcn UI
│   ├── vite.config.ts        # Vite + Tanstack Start plugin + Tailwind + Nitro
│   ├── tsr.config.json       # Tanstack Router config
│   ├── drizzle.config.ts     # Drizzle config (placeholder schema)
│   ├── src/
│   │   ├── start.ts          # Tanstack Start instance (Clerk + CSRF middleware)
│   │   ├── router.tsx        # Router with View Transitions + SSR query integration
│   │   ├── routeTree.gen.ts  # Generated route tree
│   │   ├── styles.css        # Global CSS
│   │   ├── lib/utils.ts      # cn() helper (clsx + tailwind-merge)
│   │   ├── db/
│   │   │   ├── schema.ts     # Placeholder: only `todos` table
│   │   │   └── index.ts      # Drizzle client (node-postgres)
│   │   ├── integrations/
│   │   │   ├── clerk/provider.tsx      # ClerkProvider wrapper
│   │   │   ├── clerk/header-user.tsx   # SignInButton / UserButton
│   │   │   └── tanstack-query/         # Query client provider + devtools
│   │   ├── components/ui/    # Shadcn UI: button, input, select, label, switch, slider, textarea
│   │   └── routes/
│   │       ├── __root.tsx    # Root route (ClerkProvider, devtools, meta tags)
│   │       └── index.tsx     # Home page: "Welcome to TanStack Start" placeholder
│   └── public/
```

---

## What's Already Implemented

### Backend (Rust/Axum) — `backend/src/main.rs`

**Public API:**

- `GET /api/health` — health check
- `GET /api/products` — list with search, size/color/session/tier filters, pagination
- `GET /api/premium` — premium product series
- `GET /api/products/:id` — single product with variants + images
- `GET /api/sessions` — catalog sessions (collections)
- `POST /api/orders` — create order (customer details, items, totals in cents)
- `POST /api/auth/login` — admin password login with rate limiting (10 fails / 15 min)
- `POST /api/auth/logout`

**Admin API (Bearer HMAC token):**

- `GET/POST /api/admin/products` — CRUD products
- `PUT/DELETE /api/admin/products/:id`
- `PATCH /api/admin/products/:id/session`
- `POST/PUT/DELETE /api/admin/products/:id/variants/:variant_id`
- `POST/PATCH /api/admin/products/:id/images` + `DELETE/PATCH /api/admin/products/:id/images/:image_id`
- `GET/POST /api/admin/sessions` + `PUT/DELETE /api/admin/sessions/:id`
- `POST/DELETE /api/admin/sessions/:id/background` — session background image
- `GET /api/admin/orders` + `DELETE/PATCH status /api/admin/orders/:id`

**Security:**

- Rate limiting on login (IP-based, 15-min window)
- Security headers: `nosniff`, `SAMEORIGIN`, `strict-origin-when-cross-origin`, `HSTS`
- CORS with configurable `ALLOWED_ORIGINS`
- Image validation: magic bytes (JPG/PNG/WebP), max 5 MB, max 12000 px side, 40 MP total
- Money stored in cents (integers), not floats

### Frontend (Tanstack Start) — Minimal

- ClerkProvider wrapping the app
- Tanstack Query client provider
- Tanstack Router with `defaultViewTransition: true`, `scrollRestoration: true`
- CSRF middleware + Clerk middleware on server functions
- Shadcn UI components: Button, Input, Select, Label, Switch, Slider, Textarea
- Home page is a placeholder ("Welcome to TanStack Start")
- No product pages, no cart, no checkout, no Zustand store yet

---

## Conventions & Rules

### Documentation & Library References (always)

- **Always use the context7 MCP** to fetch up-to-date documentation whenever you work with a library, framework, SDK, API, CLI tool, or cloud service — even well-known ones (Axum, sqlx, Tokio, React, TanStack, Tailwind, Clerk, Drizzle, etc.).
- **Do NOT rely on training data** for library APIs, options, defaults, versions, or supported features. Training data may be out of date; verify against current docs first.
- This applies to: API syntax, configuration, version upgrades/migrations, porting between libraries/platforms, library-specific debugging, setup instructions, and CLI usage.
- Prefer context7 over web search for library docs. If context7 has no match or errors, say what you did not check.
- Skip context7 only for: general programming concepts, core language syntax, refactoring/reviewing code that uses only APIs already present in that code, and small helpers needing no library APIs.

### Backend

- Money: always in **cents (integers)**. Never use floats for currency.
- Slugs: ASCII-only, accented chars transliterated (`ñ`→`n`, `á`→`a`, etc.), unique with numeric suffix.
- Admin auth: `Bearer <token>` HMAC token from `/api/auth/login`. Token valid 8 hours.
- All admin routes check `is_admin()` via Authorization header.
- Image uploads: validate by file **bytes** (magic bytes), not client-declared content type.
- Migrations: additive, idempotent, in `backend/migrations/` numbered sequentially.
- Error responses: JSON `{ "request": "message" }` with appropriate status codes.

### Frontend

- **Language: Spanish** for all UI copy, labels, buttons, and messages. Code, identifiers, and API fields stay in English.
- Styling: Tailwind CSS via `cn()` helper (`clsx` + `tailwind-merge`).
- Colors: use the **Boommarket palette** (see "Brand & Design" in `project-scope.md`) — primary `#373D20`, accent (CTA) `#AB6221`, background `#F4E9D7`, etc. Don't invent off-palette colors.
- Forms: Use **Tanstack Forms** + Zod (not React Hook Form).
- Auth: Clerk via `@clerk/tanstack-react-start`. Use `Show when="signed-in"/"signed-out"` for conditional UI.
- Routes: File-based in `frontend/src/routes/`. Use `createFileRoute`.
- View Transitions: enabled at router level (`defaultViewTransition: true`).
- Lint/format: Biome (`pnpm check`, `pnpm lint`, `pnpm format`).

### Reference Images

- The `images/` folder holds reference material (color references, placeholders, inspiration). It is **gitignored** — local only, never committed. Don't reference these as production assets; they're design references only.

### Database (scope target)

- PostgreSQL for production (IONOS). Backend currently uses SQLite for local dev — will need migration to `sqlx` with `postgres` feature or Drizzle + pg.
- Users table needs `role` column (`admin` | `customer`) — NOT in current schema.
- Products need `original_price` column (scope) — backend has `base_price_cents` only.

---

## Gaps vs. Project Scope

| Scope Item                    | Status                                                     |
| ----------------------------- | ---------------------------------------------------------- |
| PostgreSQL                    | ❌ Backend uses SQLite                                     |
| Clerk on backend              | ❌ Custom password auth on backend; Clerk only on frontend |
| User roles (admin/customer)   | ❌ Not in schema                                           |
| `original_price` on products  | ❌ Only `base_price_cents`                                 |
| Cart (Zustand + localStorage) | ❌ Not implemented                                         |
| Product listing/detail pages  | ❌ Backend API exists, frontend pages missing              |
| WhatsApp checkout             | ❌ Not implemented                                         |
| SEO (SSR meta tags, sitemap)  | ❌ Not implemented                                         |
| Image optimization            | ❌ Backend validates/stores; frontend optimization missing |
| Docker deploy                 | ❌ No Dockerfile yet                                       |
| Render preview deploy         | ❌ Not configured                                          |
| Admin Studio UI               | ❌ Backend API exists, frontend UI missing                 |

---

## Immediate Next Steps

1. Align backend database with scope: PostgreSQL + users table with roles + `original_price`.
2. Connect Clerk to backend (verify Clerk JWT in Axum middleware instead of custom HMAC).
3. Build frontend product catalog pages (list, detail, search, filtering).
4. Implement Zustand cart store with localStorage persistence.
5. Implement WhatsApp checkout flow (`wa.me` pre-filled link).
6. Create AGENTS.md and Context.md (this file + Context.md).
7. Dockerfile + Render preview + IONOS production deploy.
