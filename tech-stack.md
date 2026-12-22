# Tech Stack — Mini-Market E-Commerce

## Frontend

| Layer | Technology | Purpose |
|-------|------------|---------|
| Framework | [Tanstack Start](https://tanstack.com/start) | React-based full-stack frontend framework with SSR support |
| UI Components | [Shadcn UI](https://ui.shadcn.com/) | Modern, accessible, copy-and-paste React components |
| Styling | [Tailwind CSS](https://tailwindcss.com/) | Utility-first CSS for layout and responsive design |
| Data Fetching | [Tanstack Query](https://tanstack.com/query) | Server state management, caching, and synchronization |
| Client State | [Zustand](https://zustand-demo.pmnd.rs/) | Local client state, primarily the shopping cart |
| Navigation | Tanstack Router (via Tanstack Start) | Client and server-side routing with View Transitions |
| Transitions | View Transitions API | Smooth page and component transitions |
| Forms | [Tanstack Forms](https://tanstack.com/forms/latest) | Form handling, validation, and state management |
| Validation | [Zod](https://zod.dev/) | Input validation and schema parsing (used with Tanstack Forms) |

## Backend

| Layer | Technology | Purpose |
|-------|------------|---------|
| Runtime | [Rust](https://www.rust-lang.org/) | Backend language for performance and security |
| Framework | [Axum](https://docs.rs/axum/latest/axum/) | Web framework for building APIs and server routes |
| Database access | [SQLx](https://github.com/launchbadge/sqlx) | Async PostgreSQL queries and versioned migrations (backend only) |
| Database | [PostgreSQL](https://www.postgresql.org/) | Relational database for products, categories, images, and orders |
| Auth | [Clerk](https://clerk.com/) | Customer authentication and identity management on the frontend; admin API uses separate HMAC auth |

## Infrastructure & DevOps

| Layer | Technology | Purpose |
|-------|------------|---------|
| Containerization | [Docker](https://www.docker.com/) | Containerized application packaging |
| Production Hosting | IONOS | Production deployment via Docker |
| Preview Hosting | Render | Customer preview/demo deploy before production launch |
| Configuration | Environment Variables | Secrets and environment-specific configuration |

## Third-Party Integrations

| Service | Purpose |
|---------|---------|
| WhatsApp | Checkout via pre-filled `wa.me/...?text=...` message link |

## Not in Scope (for now)

- Payment gateway (Stripe, Mollie, etc.) — checkout is handled via WhatsApp
- Analytics — not required at this stage
- Inventory tracking in customer app — handled manually in the separate admin studio app
- Order management in customer app — not required
