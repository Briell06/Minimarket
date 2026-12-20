# Mini-Market E-Commerce

## Problem

We have to build a professional E-Commerce app, with user authentication, categories, products, shopping cart and responsive design. The app should allow users to browse products, add them to the cart, and complete purchases securely via WhatsApp. It is a production product, not a learning project, so we care about SEO, image optimizations, and user experience.

## Solution

We will develop a web application using modern web technologies that provides a seamless shopping experience. The app will include user authentication with roles (admin and customer), product categorization with variants, a shopping cart persisted in localStorage, and a responsive design to ensure usability across different devices. Admins can access a studio app to manage products, categories, inventory, etc.

## Features

- Shadcn UI for a modern and responsive user interface.
- Tailwind CSS for styling and layout to ensure a visually appealing design.
- Clerk for user authentication and secure login/signup processes.
- Tanstack Start for the frontend framework to build a dynamic and interactive user interface.
- Tanstack Query for efficient data fetching and state management.
- Rust for backend development to ensure performance and security, mainly using Axum.
- drizzle ORM for database management and interactions.
- PostgreSQL as the database to store user information, product details, and order history.
- Zod for input validation to ensure data integrity and prevent invalid data submissions.
- Zustand for state management to handle application state effectively, like in the shopping cart section.
- View Transitions for smooth navigation and transitions between different pages and components.

## Domain Decisions

- **Checkout & Payments**: Purchases are completed via WhatsApp using a pre-filled message link (`wa.me/...?text=...`) with the cart info.
- **Inventory & Stock**: Not tracked in the customer app; handled manually in a separate admin "studio app" where admins edit, add, remove, and view all products, categories, etc.
- **Order Management**: Not needed in the customer app.
- **Cart Persistence**: Cart is persisted in localStorage.
- **Authorization/Roles**: Two roles — `admin` and `customer`. Admins have access to the studio app.
- **Security**: Handled in the backend with rate limiting, throttling, and security best practices.
- **Deployment & DevOps**: Deployed to IONOS via Docker. First, a deploy to Render for customer preview.
- **Error Handling**: Covers product-not-found, internet errors, and other needed cases.
- **Analytics**: Not needed for now.

## Product Data

Products may vary (groceries, food, clothing, etc.). Depending on type or category, products will have variants, images, price, original_price (for discounts), category, descriptions, filtering, and searching.

## Non-Functional Requirements

- **SEO**: Optimized for search engines with Server Side Rendering (SSR).
- **Image Optimization**: Optimized product images for performance and visual quality.
- **User Experience**: Professional look and feel across all devices.
- **Responsive Design**: Usable on different screen sizes.
