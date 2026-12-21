# Context.md — Mini-Market E-Commerce

Implementation context for developers and AI agents working on this project.

---

## 1. Project Vision

A professional e-commerce mini-market selling groceries, food, clothing, and more. Users browse products, add to cart, and complete purchases via WhatsApp. Admins manage products/categories/orders through a separate studio app. Production deployment on IONOS (Docker), with a Render preview for customer demos.

---

## 2. Domain Decisions (from project-scope.md)

- **Checkout**: WhatsApp only — pre-filled `wa.me/...?text=...` message link with cart info. No payment gateway.
- **Cart**: Persisted in `localStorage` via Zustand.
- **Roles**: `admin` and `customer`. Admins access the studio app.
- **Inventory**: Not tracked in customer app. Manual via studio app.
- **Order management**: Not needed in customer app.
- **Security**: Backend rate limiting, throttling, security best practices.
- **Deployment**: Docker to IONOS (prod), Render (preview).
- **Error handling**: Product-not-found, internet errors, etc.
- **Analytics**: Not needed for now.
- **SEO**: SSR with dynamic meta tags, sitemap, JSON-LD.
- **Image optimization**: Optimized product images.

---

## 3. Data Model (Target — not fully implemented)

### Users

- id, clerk_id, email, role (`admin` | `customer`), created_at

### Categories

- id, name, slug, description

### Products

- id, name, slug, description, price, **original_price** (discount), category_id, images[], is_active, created_at, updated_at

### Product Variants

- id, product_id, name (e.g. "Size"), value (e.g. "M"), price_adjustment, stock, is_active

### Orders (customer app)

- id, user_id, customer_name, customer_phone, delivery_address, notes, total, status, whatsapp_sent, created_at

### Order Items

- id, order_id, product_id, variant_id, product_name_snapshot, size_snapshot, color_snapshot, unit_price, quantity, line_total

---

## 4. Current Implementation State

### Backend (`backend/`) — ~80% of API done

**Stack**: Rust, Axum, sqlx (PostgreSQL), uuid, chrono, hmac/pbkdf2 (auth), tower-http (CORS, security headers, static file serving).

**What works:**

- Full product catalog API with search, filtering (size, color, session, tier), pagination
- Premium product series endpoint
- Product variants (size, color, SKU, price override, stock)
- Product images (upload with validation, reorder, alt text, delete)
- Sessions/categories with background images
- Orders (create with customer details, snapshots, totals in cents)
- Admin order management (list, delete, update status: Pending/Confirmed/Preparing/Shipped/Delivered/Cancelled)
- Admin auth: password login with HMAC token (8h expiry), rate limiting (10 fails / 15 min)
- Security headers, CORS, image validation (magic bytes, size, dimensions)

**What needs changing:**

- Auth: Custom HMAC → Clerk JWT verification
- Production schema already includes `users.role` and `products.original_price_cents`

### Frontend (`frontend/`) — ~10% done

**Stack**: Tanstack Start, Tanstack Router, Tanstack Query, Tanstack Forms, Clerk, Shadcn UI, Tailwind v4, Zod, Biome.

**What works:**

- Project scaffolded with Vite
- Clerk provider wrapping app
- Tanstack Query client provider
- Router with View Transitions enabled
- Shadcn UI components (button, input, select, label, switch, slider, textarea)
- Home page placeholder

**What needs building:**

- All e-commerce routes (products, product detail, cart, checkout)
- Zustand cart store
- WhatsApp checkout flow
- SEO meta tags, sitemap
- Admin studio UI (separate routes or app)

---

## 5. Key Files to Know

| File                             | Purpose                                                     |
| -------------------------------- | ----------------------------------------------------------- |
| `backend/src/main.rs`            | Entire Axum API (773 lines)                                 |
| `backend/migrations/`            | 8 PostgreSQL migrations (0001–0008)                         |
| `frontend/src/start.ts`          | Tanstack Start instance (Clerk + CSRF middleware)           |
| `frontend/src/router.tsx`        | Router config (View Transitions, SSR query)                 |
| `frontend/src/routes/__root.tsx` | Root route (ClerkProvider, devtools, meta)                  |
| `frontend/src/routes/index.tsx`  | Home placeholder                                            |
| `frontend/src/lib/api.ts`        | Typed client for the Rust API (no ORM)                      |
| `frontend/src/lib/utils.ts`      | `cn()` helper                                               |
| `frontend/src/components/ui/`    | Shadcn UI primitives                                        |
| `frontend/package.json`          | Dependencies (Tanstack Forms `@tanstack/react-form` 1.33.6) |
| `backend/Cargo.toml`             | Backend dependencies                                        |

---

## 6. Conventions to Follow

### Naming

- Use `original_price` (not `fake_price`) for discount pricing.
- Money in cents (integers) in DB; convert to float only for display.
- Slugs: ASCII, lowercase, hyphenated, unique.

### Frontend

- Forms: Tanstack Forms + Zod validation.
- Styling: Tailwind via `cn()` helper.
- Auth: Clerk `Show`/`SignInButton`/`UserButton` components.
- Routes: File-based, `createFileRoute`.
- State: Zustand for cart (localStorage persistence).

### Backend

- Admin routes: check `is_admin()` via `Authorization: Bearer <token>`.
- Public API: no auth required for catalog.
- Errors: JSON `{ "request": "message" }`.
- Images: validate by magic bytes, not content-type header.

### Git / Workflow

- Branch strategy: `main`, `develop`, `feature/*`
- Commit messages: conventional commits (`feat:`, `fix:`, `chore:`, `docs:`)

---

## 7. Environment Variables

### Backend

- `DATABASE_URL` — PostgreSQL connection string (local dev default: `postgresql://devuser:...@localhost:5432/boom_market`)
- `ADMIN_PASSWORD_HASH` — PBKDF2 hash of admin password
- `AUTH_SIGNING_KEY` — HMAC signing key for admin tokens
- `UPLOADS_DIR` — directory for uploaded images (default: `uploads`)
- `FRONTEND_DIR` — path to built frontend static files
- `PORT` — server port (default: 8080)
- `ALLOWED_ORIGINS` — comma-separated CORS origins
- `PUBLIC_SCHEME` — `http` or `https` for public URLs
- `RUST_LOG` — logging level

### Frontend

- `API_BASE_URL` — URL of the Rust API used by server functions (default `http://localhost:8080/api`)
- Clerk keys: `VITE_CLERK_PUBLISHABLE_KEY` (check Clerk docs for exact prefix)

---

## 8. Deployment Plan

1. **Render** — preview deploy for customer review (before IONOS)
2. **IONOS** — production deploy via Docker
3. Dockerfile needed (multi-stage: build Rust binary + frontend, serve static files)
4. Domain DNS + SSL on IONOS

---

## 9. Open Questions / Decisions Pending

- Will the admin studio be a separate app or admin routes within the same frontend?
- How will Clerk roles be synced to the backend? (Clerk metadata vs. DB `users` table)
- WhatsApp message format: full cart item list or order reference ID? (URL length limits)
- Image optimization strategy on frontend: Next/Image equivalent, or manual?
- Docker base image for Rust backend (distroless, slim, etc.)?
