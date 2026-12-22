# Boommarket — Mini-Market E-Commerce

## Product Identity

- **Name**: Boommarket
- **Frontend language**: Spanish (all UI copy, labels, messages). Code, identifiers, and API fields stay in English.
- **Reference images**: the `images/` folder holds reference material (color references, placeholders, inspiration). It is **gitignored** — local only, never committed.

## Brand & Design

Warm, earthy, natural palette. The hex values below are the assigned roles derived from the provided reference palette; exact shades can be fine-tuned but should stay close to these.

| Role                | Hex       | Usage                                                         |
| ------------------- | --------- | ------------------------------------------------------------- |
| Primary             | `#373D20` | Deep forest green — brand, navbar, primary buttons            |
| Primary foreground  | `#F4E9D7` | Cream text/icons on primary                                   |
| Secondary           | `#717744` | Olive green — secondary buttons, tags, accents                |
| Accent (CTA)        | `#AB6221` | Caramel/amber — add-to-cart, checkout, key calls to action    |
| Accent foreground   | `#F4E9D7` | Cream text/icons on accent                                    |
| Destructive         | `#701019` | Deep red — errors, delete/destructive actions                 |
| Background          | `#F4E9D7` | Warm cream page background                                    |
| Card / surface      | `#E8E1D7` | Cards, panels, raised surfaces                                |
| Muted surface       | `#D9CAB3` | Subtle fills, hover states, input backgrounds                 |
| Border              | `#B49F8B` | Taupe borders, dividers, outlines                             |
| Foreground (text)   | `#0E1C0C` | Near-black green — body text, headings                        |
| Muted foreground    | `#5C3A2B` | Brown — secondary text, captions, placeholders                |
| Success             | `#4D651A` | Forest green — success states, in-stock badges                |
| Warning / promo     | `#D39F61` | Tan/gold — warnings, highlights                               |
| Discount badge      | `#F4E2A5` | Pale yellow — discount/original-price badges, sale highlights |
| Info / highlight    | `#B3543C` | Terracotta — info badges, featured highlights                 |
| Brand alt           | `#5B0F1A` | Burgundy — optional hero accents                              |

## Problem

We have to build a professional E-Commerce app, with user authentication, categories, products, shopping cart and responsive design. The app should allow users to browse products, add them to the cart, and complete purchases securely via WhatsApp. It is a production product, not a learning project, so we care about SEO, image optimizations, and user experience.

## Solution

We will develop a web application using modern web technologies that provides a seamless shopping experience. The app includes Clerk-managed customer authentication, one category per product, a shopping cart persisted in localStorage, and a responsive design to ensure usability across different devices. Admins access a studio app (separate backend auth) to manage products, categories, images, and orders.

## Features

- Shadcn UI for a modern and responsive user interface.
- Tailwind CSS for styling and layout to ensure a visually appealing design.
- Clerk for user authentication and secure login/signup processes.
- Tanstack Start for the frontend framework to build a dynamic and interactive user interface.
- Tanstack Query for efficient data fetching and state management.
- Rust for backend development to ensure performance and security, mainly using Axum.
- SQLx in the Rust backend for direct PostgreSQL queries and migrations (the frontend has no ORM and talks only to the backend API).
- PostgreSQL as the single database to store product details, categories, images, and order history. Customer identities are managed by Clerk, not stored in this database.
- Zod for input validation to ensure data integrity and prevent invalid data submissions.
- Zustand for state management to handle application state effectively, like in the shopping cart section.
- View Transitions for smooth navigation and transitions between different pages and components.

## Domain Decisions

- **Checkout & Payments**: Purchases are completed via WhatsApp using a pre-filled message link (`wa.me/...?text=...`) with the cart info.
- **Inventory & Stock**: Not tracked in the customer app; handled manually in a separate admin "studio app" where admins edit, add, remove, and view all products, categories, etc.
- **Order Management**: Not needed in the customer app.
- **Cart Persistence**: Cart is persisted in localStorage.
- **Authorization/Roles**: Customer accounts are managed by Clerk. The admin studio uses backend admin authentication; no `users` table or role column is stored in PostgreSQL.
- **Security**: Handled in the backend with rate limiting, throttling, and security best practices.
- **Deployment & DevOps**: Deployed to IONOS via Docker. First, a deploy to Render for customer preview.
- **Error Handling**: Covers product-not-found, internet errors, and other needed cases.
- **Analytics**: Not needed for now.

## Product Data

Products are groceries, food, household goods, etc. Each product belongs to zero or one category and has a name, slug, description, price, optional original_price (for discounts), images, and published state. Products have no variants, stock fields, or premium series. Customers can filter and search by text, category, and offers.

## Non-Functional Requirements

- **SEO**: Optimized for search engines with Server Side Rendering (SSR).
- **Image Optimization**: Optimized product images for performance and visual quality.
- **User Experience**: Professional look and feel across all devices.
- **Responsive Design**: Usable on different screen sizes.
