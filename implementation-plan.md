# Implementation Plan — Mini-Market E-Commerce

> **Legacy plan (historical).** The domain refactor of 22 Dec 2026 removed product variants, premium, catalog sessions, and the local `users` table, and introduced categories. Use `AGENTS.md`, `Context.md`, `ROADMAP.md`, and the tasklists as the current source of truth; references below to variants, users, CRUD by role, etc. are superseded.

Breakdown of the project into small, actionable tasks grouped by phase. Tasks are ordered by dependency where possible.

## Phase 0 — Project Setup & Foundation

1. Initialize git repository and set branch strategy (main, develop, feature/*).
2. Scaffold Tanstack Start project.
3. Configure Tailwind CSS and Shadcn UI component registry.
4. Set up Clerk authentication (CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY env vars).
5. Install and configure Rust toolchain + Axum backend.
6. Set up PostgreSQL + SQLx in the Rust backend (DATABASE_URL env var).
7. Configure environment variables for local development (.env.example).
8. Set up Dockerfile for local containerization.
9. Configure Tanstack Query client provider.
10. Configure Zustand store skeleton (cart state).
11. Add Zod validation utilities shared between frontend and backend.

## Phase 1 — Database Schema & Backend API

1. SQLx migration: `users` table (id, clerk_id, role: admin | customer, email, created_at).
2. SQLx migration: `categories` (catalog_sessions) table (id, name, slug, description).
3. SQLx migration: `products` table (id, name, slug, description, price, original_price, session_id, images[], stock, is_active).
4. SQLx migration: `product_variants` table (id, product_id, size, color, price_override, is_active).
5. SQLx migration: `orders` table (id, customer details, total, status, created_at).
6. SQLx migrations applied to local PostgreSQL (and exposed through the Rust API for the frontend).
7. Rust Axum: GET /api/products (list with filtering/search/pagination).
8. Rust Axum: GET /api/products/:id (single product detail).
9. Rust Axum: GET /api/categories (list categories).
10. Rust Axum: GET /api/categories/:slug/products (products by category).
11. Rust Axum middleware: authenticate user via Clerk JWT / session.
12. Rust Axum middleware: authorize admin role for protected routes.
13. Rust Axum: rate limiting / throttling middleware on public endpoints.
14. Zod schemas for all API request/response validation.

## Phase 2 — Authentication & User Roles

1. ClerkProvider setup wrapping Tanstack Start app.
2. Sign-in page (Clerk pre-built or custom Shadcn UI).
3. Sign-up page.
4. User profile / account page.
5. Role-based access control hook (useRole / useAuth) to check admin vs customer.
6. Protected route wrapper for admin-only pages.
7. Redirect logic after login based on role (admin → studio entry, customer → home).

## Phase 3 — Catalog (Products & Categories)

1. Category list / sidebar navigation component.
2. Product listing page with grid layout (Shadcn UI cards).
3. Product detail page with images, price, original_price (discount badge), description, variants selector.
4. Product image gallery with optimized images (next/image equivalent or Tanstack Start image handling).
5. Search bar (debounced input).
6. Category filter / filter sidebar.
7. Product sorting (price, name, newest).
8. "Out of stock" / unavailable product state UI.
9. SEO: dynamic meta tags (title, description) per product and category page (SSR).
10. SEO: structured data (JSON-LD) for products.
11. SEO: sitemap.xml and robots.txt generation.

## Phase 4 — Shopping Cart (localStorage)

1. Zustand cart store: add item, remove item, update quantity, clear cart.
2. Persist cart to localStorage (rehydrate on client mount).
3. Cart drawer / sidebar component (Shadcn UI).
4. Cart icon badge in header showing item count.
5. Cart page showing line items, subtotal, original_price savings.
6. Variant selection handling in cart (size/color/etc.).
7. Empty cart state UI.
8. Cart validation: check product still exists and is active before checkout.

## Phase 5 — Checkout via WhatsApp

1. Checkout page: review cart, enter contact details (name, phone, notes).
2. Generate pre-filled WhatsApp message (`wa.me/...?text=...`) with order summary.
3. "Send via WhatsApp" button that opens the WhatsApp link.
4. Order saved to backend (orders table) with status "pending_whatsapp".
5. Success page after order submission.
6. Error handling: cart empty, product out of stock, WhatsApp link generation failure.
7. Mobile detection: open WhatsApp app vs WhatsApp Web.

## Phase 6 — Frontend Polish & UX

1. View Transitions between pages.
2. Responsive design: mobile navbar, drawer menu, product grid breakpoints.
3. Loading skeletons for product pages and lists.
4. Error boundaries and fallback UI (404 product not found, network error).
5. Toast notifications (add to cart, order sent, errors).
6. Image optimization: lazy loading, placeholder, responsive image sizes.
7. Professional UI polish: spacing, typography, hover states, focus states.

## Phase 7 — Admin Studio App (Separate App / Admin Routes)

1. Admin dashboard: stats (total products, orders, etc.).
2. Product CRUD: create, edit, delete products (images, price, original_price, variants).
3. Category CRUD: create, edit, delete categories.
4. Inventory management: toggle is_active, stock adjustments (manual).
5. Order management: view orders, mark status.
6. Admin auth guard: only users with role=admin can access.
7. Admin layout separate from customer layout.

## Phase 8 — Deployment & DevOps

1. Dockerfile optimized for production (multi-stage build for Rust + frontend).
2. Docker Compose for local dev (app + PostgreSQL).
3. Render.com account setup and preview deploy configuration.
4. Render environment variables (Clerk keys, DATABASE_URL, etc.).
5. Render deploy pipeline (auto-deploy from main/develop branch).
6. IONOS server provisioning (Docker host).
7. IONOS environment variables configuration.
8. IONOS Docker deploy (production).
9. Domain DNS configuration for production (IONOS).
10. SSL/TLS certificate setup (production).
11. Database migration strategy for production (`sqlx migrate` on backend startup).

## Phase 9 — Testing & Launch Prep

1. Unit tests: Zod schemas, Zustand cart logic.
2. Integration tests: Axum API endpoints (product list, product detail, auth).
3. E2E smoke tests: browse → add to cart → WhatsApp checkout.
4. SEO audit: meta tags, sitemap, mobile usability.
5. Performance audit: image sizes, bundle size, Lighthouse score.
6. Bug fixes and polish based on testing.
7. Customer preview deploy on Render for stakeholder review.
8. Production deploy to IONOS after customer approval.

## Suggested Order to Start

1. Phase 0 (Project Setup)
2. Phase 1 (Database & Backend API)
3. Phase 2 (Auth & Roles)
4. Phase 3 (Catalog)
5. Phase 4 (Cart)
6. Phase 5 (WhatsApp Checkout)
7. Phase 6 (Frontend Polish)
8. Phase 7 (Admin Studio)
9. Phase 8 (Deployment)
10. Phase 9 (Testing & Launch)
