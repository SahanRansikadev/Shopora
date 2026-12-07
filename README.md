# Shopora

Shopora is a bilingual (English / Sinhala) marketplace presentation site with a working MVP backend for customer accounts, seller stores and products, carts, orders, and administration.

## Stack

- Next.js App Router, React, TypeScript, Tailwind CSS, and Framer Motion
- Supabase Auth for accounts and bearer-token sessions
- Supabase-hosted PostgreSQL with Prisma ORM 7
- Zod request validation

The presentation homepage remains intact. Sign-in and sign-up pages use the Auth API, and authenticated customers land on a dashboard for browsing products, managing their cart, checking out, and viewing recent orders.

## Requirements

- Node.js 20.9 or newer
- npm
- A Supabase project with its PostgreSQL database available

## Configure Supabase

1. Copy `.env.example` to `.env.local`.
2. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` from the Supabase project's API settings.
3. Set `DATABASE_URL` to the PostgreSQL connection string used by the running app. A Supabase pooler URL is suitable for serverless deployments.
4. Set `DIRECT_URL` to the direct PostgreSQL connection string for Prisma migrations when available. Migrations use `DIRECT_URL` first and fall back to `DATABASE_URL`.
5. In Supabase Auth, configure allowed signup and email-confirmation settings for the application.

Keep all database credentials and service-role keys server-side. Never use a `NEXT_PUBLIC_` prefix for these values. `SUPABASE_SERVICE_ROLE_KEY` is only used by the local seed script to verify an existing user before promoting that user to admin.

## Local development and database

```bash
npm install
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

`db:deploy` applies the checked-in migration to the configured Supabase database. Review and test migrations against a non-production Supabase project before production deployment. The initial migration uses Supabase's `auth.users` table to create and backfill application profiles, so it is not intended for a standalone PostgreSQL database.

For schema changes during local development, update `prisma/schema.prisma`, generate a migration with `npx prisma migrate dev --name <description>`, and commit the generated migration. Migrations provision the default product categories; `npm run db:seed` also creates or refreshes them for existing environments. It does not create an administrator unless the optional admin variables below are configured.

### Optional administrator promotion

Create the intended user through Supabase Auth first, then set the user's exact UUID and email along with a display name:

```dotenv
SUPABASE_SERVICE_ROLE_KEY=your-server-side-service-role-key
SEED_ADMIN_USER_ID=existing-supabase-auth-user-uuid
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_FULL_NAME=Shopora Admin
```

Run `npm run db:seed`. The seed script verifies the UUID/email pair against Supabase Auth before assigning the `ADMIN` role. Public registration only accepts `CUSTOMER` or `SELLER`; application roles are read from PostgreSQL, not trusted from token metadata.

## API

All endpoints are under `/api`. Successful responses use `{ "data": ..., "error": null }`; errors use `{ "data": null, "error": { "code": "...", "message": "...", "details": ... } }`. Protected endpoints require `Authorization: Bearer <accessToken>`. Pagination endpoints accept `page` (default `1`) and `limit` (default `20`, maximum `100`).

The web UI is available at `/signin`, `/signup`, and `/customer`. Customer access requires an active `CUSTOMER` account; sign-in redirects customers to `/customer`.

### Public and authentication

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/categories` | List active categories |
| `GET` | `/api/products?page=1&limit=20&q=&categoryId=` | Browse active products from approved, enabled stores |
| `GET` | `/api/products/:id` | Get a public product |
| `POST` | `/api/auth/register` | Register a customer or seller |
| `POST` | `/api/auth/login` | Sign in with email and password |
| `POST` | `/api/auth/refresh` | Refresh a Supabase session using `{ "refreshToken": "..." }` |
| `GET` | `/api/auth/me` | Get the authenticated application profile |
| `GET`, `PATCH` | `/api/profile` | Read or update the authenticated profile |

Registration accepts `{ "role": "CUSTOMER", "email": "...", "password": "...", "fullName": "..." }`. Seller registration also requires `storeName` and `storeSlug`, with optional `storeDescription`; seller stores start in `PENDING` status. `PATCH /api/profile` accepts optional `fullName` and `phone` fields.

### Customer

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/cart` | Read the authenticated customer's cart |
| `POST` | `/api/cart/items` | Add `{ "productId": "...", "quantity": 1 }` |
| `PATCH` | `/api/cart/items/:id` | Set `{ "quantity": 2 }` |
| `DELETE` | `/api/cart/items/:id` | Remove a cart item |
| `GET` | `/api/orders?page=1&limit=20` | List the customer's orders |
| `POST` | `/api/orders` | Check out the cart; creates a separate order for each seller |
| `GET` | `/api/orders/:id` | Read one of the customer's orders |
| `PATCH` | `/api/orders/:id` | Cancel the customer's order with `{ "status": "CANCELLED" }` before shipment |

### Seller

Seller endpoints require an authenticated `SELLER`. Product management and order workflows require an approved store.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET`, `PATCH` | `/api/seller/store` | Read or update the seller's store |
| `GET`, `POST` | `/api/seller/products` | List or create products |
| `PATCH`, `DELETE` | `/api/seller/products/:id` | Update or archive a product |
| `GET` | `/api/seller/orders?page=1&limit=20` | List orders for the seller's store |
| `PATCH` | `/api/seller/orders/:id` | Change an order's status and optional `trackingNote` |

Product creation requires `categoryId`, `name`, `slug`, and `price`; optional fields are `description`, `stock`, `imageUrls`, and `status` (`DRAFT`, `ACTIVE`, or `ARCHIVED`). Product images are currently stored as validated URL strings; there is no image upload or Supabase Storage integration yet.

### Admin

Admin endpoints require an authenticated `ADMIN`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/admin/dashboard` | Read MVP dashboard counts |
| `GET` | `/api/admin/users?page=1&limit=20&role=` | List application users |
| `PATCH` | `/api/admin/users/:id` | Enable or disable a user with `{ "isActive": true }` |
| `GET` | `/api/admin/stores?page=1&limit=20&status=` | List seller stores |
| `PATCH` | `/api/admin/stores/:id` | Approve or reject a store |
| `GET`, `POST` | `/api/admin/categories` | List or create categories |
| `PATCH`, `DELETE` | `/api/admin/categories/:id` | Update or deactivate a category |
| `GET` | `/api/admin/products?page=1&limit=20&status=` | List products |
| `GET`, `PATCH` | `/api/admin/products/:id` | Read or update a product |
| `GET` | `/api/admin/orders?page=1&limit=20&status=` | List orders |
| `PATCH` | `/api/admin/orders/:id` | Change an order's status and optional `trackingNote` |

Store moderation accepts `status: "APPROVED"` or `status: "REJECTED"`; rejection requires a `rejectionReason`. Category deletion is a soft deactivation so existing product and order records remain intact.

Order statuses follow a guarded transition flow: `PENDING` → `CONFIRMED` → `PROCESSING` → `SHIPPED` → `DELIVERED`. Orders can be cancelled before shipment; cancellation restores reserved stock. Checkout and stock reservation run transactionally.

## Security and scope

- API authorization verifies Supabase access tokens and resolves the role and active status from `UserProfile`.
- Signup cannot assign the `ADMIN` role. Admin promotion is an explicit, verified seed operation.
- The initial migration enables PostgreSQL row-level security on application tables without client-facing policies. The API uses the server-side Prisma database connection; do not expose database credentials to browsers.
- Payment processing, shipping-provider integrations, tax calculation, notification emails, image uploads, and seller/admin dashboards are outside this MVP.

## Build and deploy

```bash
npm run build
npm run start
```

For Vercel, configure `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `DATABASE_URL` as server environment variables. Apply database migrations separately with `npm run db:deploy` using a deployment environment that has database access. Do not configure the service-role key unless you are intentionally running the admin seed script.

## Customize the presentation

- Replace `hello@shopora.com` in `src/components/shopora-landing.tsx` with the official contact email.
- Review the About, Mission, and Vision copy for the actual business.
- Hero and section photography use remote Unsplash image URLs; replace them with licensed brand/product images.
- English and Sinhala copy is in `src/lib/translations.ts`.
