# E-commerce Ordering & Payment System

Backend for a multi-provider e-commerce ordering system, built for the Raco AI Technologies backend assessment. Node.js, Express, TypeScript, Prisma (PostgreSQL/Neon), Redis, Stripe, and bKash (via UddoktaPay sandbox).

## Design & Algorithm Highlights

| Requirement | Where it lives |
|---|---|
| OOP principles | `Order` class in `src/app/modules/Order/order.class.ts` encapsulates line/total calculation |
| Strategy pattern (payments) | `src/app/modules/Payment/strategies/` — `PaymentStrategy` interface, `StripeStrategy`, `BkashStrategy`, selected via `payment-strategy.factory.ts` |
| DFS category traversal | `CategoryService.getDescendantIds` / `getTree` in `src/app/modules/Category/category.service.ts` |
| Redis caching | Category tree cached in `category.service.ts` (`category:tree` key, 1hr TTL, graceful fallback if Redis is down) |
| Deterministic stock reduction | `ProductService.reduceStock` — atomic conditional `updateMany`, called inside the payment-confirmation transaction |

## Prerequisites

- Node.js 20+
- Docker & Docker Compose
- A Neon (or any) PostgreSQL connection string
- Stripe test-mode account
- ngrok (for exposing local webhooks to Stripe/UddoktaPay)

## Getting Started

1. **Clone and install**
```bash
   git clone <repository-url>
   cd <project-folder>
   npm install
```

2. **Configure environment**
```bash
   cp .env.example .env
```
   Fill in `DATABASE_URL`, `DIRECT_URL`, JWT secrets, Stripe keys, and UddoktaPay config. See comments in `.env.example` for details.

3. **Set up the database**
```bash
   npx prisma migrate dev --name init
   npx prisma generate
```

4. **Run the server** — an admin user is created automatically on first boot via `initiateSuperAdmin()`:
Email: admin@gmail.com
Password: 12345678
(Change this password immediately in any non-local environment.)

   Or run locally without Docker:
```bash
   docker compose up -d redis   # Redis only
   npm run dev
```

   Or with Docker (recommended):
```bash
   docker compose up -d --build
```
   Starts Redis + the API together. API available at `http://localhost:5555`.

5. **Seed sample categories & products** (optional, for testing product/category endpoints without manual data entry)
```bash
   npx prisma db seed
```
   Adds "Electronics" (with "Laptops"/"Phones" subcategories) and 5 sample products.

## Testing Payment Webhooks Locally

Stripe and UddoktaPay both need a public URL to reach your local server.

```bash
npx ngrok http 5555
```

Copy the `https://...ngrok-free.dev` URL it prints, then:
- **Stripe**: add it as a webhook endpoint in Stripe Dashboard → Developers → Webhooks, pointing to `<ngrok-url>/api/v1/payments/webhook/stripe`. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
- **bKash (UddoktaPay)**: set `UDDOKTAPAY_REDIRECT_URL` and `UDDOKTAPAY_WEBHOOK_URL` in `.env` to `<ngrok-url>/api/v1/payments/webhook/bkash/callback`, then rebuild (`docker compose up -d --build`).

Note: ngrok's free tier issues a new URL on every restart unless you claim a static domain — update the webhook config each time it changes.

## API Overview

Base path: `/api/v1`

### Auth
| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Log in, returns access + refresh tokens |
| POST | `/auth/refresh-token` | Get a new access token |

### Users
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/users/me` | User/Admin | Get own profile |
| PATCH | `/users/me` | User/Admin | Update own profile |

### Categories
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/categories/tree` | Public | Full category tree (Redis-cached) |
| POST | `/categories` | Admin | Create category |
| PATCH | `/categories/:id` | Admin | Update category |
| DELETE | `/categories/:id` | Admin | Delete category (fails if it has children) |

### Products
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/products` | Public | List products (supports `searchTerm`, `categoryId`, pagination) |
| GET | `/products/:id` | Public | Get single product |
| GET | `/products/:id/recommend` | Public | Recommended products (same category subtree via DFS) |
| POST | `/products` | Admin | Create product |
| PATCH | `/products/:id` | Admin | Update product |
| DELETE | `/products/:id` | Admin | Soft-delete (sets INACTIVE) |

### Orders
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/orders` | User/Admin | Create order from cart items |
| GET | `/orders/my-orders` | User/Admin | List own orders |
| GET | `/orders/:id` | User/Admin | Get single order (owner or admin only) |
| PATCH | `/orders/:id/cancel` | User/Admin | Cancel a pending order |

### Payments
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/payments/initiate` | User/Admin | Start payment (`provider: "stripe"` or `"bkash"`) |
| POST | `/payments/verify/:provider` | User/Admin | Manually verify/finalize a payment |
| POST | `/payments/webhook/stripe` | — | Stripe webhook (signature-verified) |
| GET | `/payments/webhook/bkash/callback` | — | UddoktaPay redirect/callback |

A full Postman collection is included at `postman/ecommerce-api.postman_collection.json`.

## Payment Flow

1. User creates an order → `status: PENDING`, totals calculated via the `Order` OOP class.
2. User calls `/payments/initiate` with a provider → strategy pattern selects Stripe or bKash, returns a `clientSecret` (Stripe) or `redirectUrl` (bKash).
3. Payment completes on the provider's side → webhook/callback fires → `PaymentService` verifies the result and, inside a single DB transaction, decrements stock and flips the order to `PAID`.
4. All finalize paths are idempotent — a payment already marked `SUCCESS` short-circuits without double-decrementing stock.

## Notes on bKash Integration

bKash payments are processed through [UddoktaPay](https://uddoktapay.readme.io), a payment aggregator whose sandbox includes bKash as a checkout method — used here in place of a direct bKash merchant account due to sandbox account access issues during development. The `Strategy` interface and provider-swapping architecture (`payment-strategy.factory.ts`) mean switching to a direct bKash Payment Gateway integration later requires only a new class implementing `PaymentStrategy`, with no changes to `OrderService` or `PaymentService`.

## Documentation

- [System Architecture](docs/architecture.svg)
- [ERD](docs/ERD.svg)
- [Stripe Payment Flow](docs/payment-flow-stripe.svg)
- [bKash Payment Flow](docs/payment-flow-bkash.svg)
- [Postman Api Documentation](https://documenter.getpostman.com/view/40847103/2sBY4QtfHu)
