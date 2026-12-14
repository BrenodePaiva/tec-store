# FSW Store

> **Tech Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui (base-nova) · Prisma 7 (PostgreSQL) · Better Auth · Stripe · AWS S3

A modern, full-featured e-commerce storefront built with the latest Next.js and React ecosystem. Features a polished shop experience with product catalog, offers, search, cart, checkout (Stripe), reviews, and a complete admin dashboard with analytics.

---

## ✨ Features

### 🛍️ Shop (Customer-facing)

| Feature            | Description                                                                                                              |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| **Home**           | Hero banners, category grid, featured offers carousel, product catalog with infinite scroll                              |
| **Category Pages** | Filterable product grid, breadcrumb navigation, SEO metadata                                                             |
| **Product Detail** | Image gallery with zoom, variant selection, add to cart, reviews with helpful votes, store replies, recommended products |
| **Offers**         | Discounted products page with filter/sort                                                                                |
| **Search**         | Full-text search with filters (category, price, rating, stock)                                                           |
| **Cart**           | Persistent client-side cart (localStorage), slide-out sheet, quantity controls                                           |
| **Checkout**       | Stripe Checkout (cards + Pix), async payment handling, webhook reconciliation                                            |
| **Orders**         | Order history, status tracking, order details                                                                            |
| **Reviews**        | Star ratings, helpful votes, store replies, purchase verification                                                        |
| **Auth**           | Google OAuth via Better Auth, session management                                                                         |

### 📊 Admin Dashboard

| Feature        | Description                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------ |
| **Dashboard**  | Revenue charts, KPIs, payment health, top products/customers, category revenue, low stock alerts |
| **Products**   | CRUD with image upload (S3), Stripe price sync, discount management, inventory                   |
| **Categories** | CRUD with image upload, drag-to-reorder (planned)                                                |
| **Orders**     | List with status filters, detail view, refund actions                                            |
| **Reviews**    | Moderation (publish/hide), store replies, helpful vote overview                                  |
| **Analytics**  | Revenue trends, product performance, customer insights (time-range selector)                     |

---

## 🖼️ Screenshots

### Home Page

![Home Page](docs/screenshots/home.png)

### Offers Page

![Offers Page](docs/screenshots/offers.png)

### Category Page (Mouses)

![Category Page](docs/screenshots/categorymouses.png)

### Product Detail

![Product Detail](docs/screenshots/productlogitech-mx-master-3s.png)

### Search Results

![Search Results](docs/screenshots/search.png)

### Admin Dashboard

![Admin Dashboard](docs/screenshots/dashboard.png)

### Admin Products Management

![Admin Products](docs/screenshots/dashboardproducts.png)

---

## 🏗️ Architecture

```
src/
├── app/                          # Next.js App Router pages
│   ├── (shop)/                   # Customer-facing route group
│   │   ├── (home)/               # Home page sections
│   │   ├── category/[slug]/      # Category pages
│   │   ├── product/[slug]/       # Product detail + gallery, reviews
│   │   ├── offers/               # Discounted products
│   │   ├── search/               # Search with filters
│   │   ├── checkout/             # Stripe checkout flow
│   │   ├── orders/               # Order history
│   │   └── layout.tsx            # Shop layout (Header, Footer, Toaster)
│   ├── (admin)/                  # Admin route group (protected)
│   │   ├── dashboard/            # Analytics + management pages
│   │   └── login/                # Admin login
│   ├── api/                      # API routes (Stripe webhook, auth)
│   └── _queries/                 # Server-only cached queries (React cache)
├── components/
│   └── ui/                       # shadcn/ui (base-nova) components
├── modules/                      # Feature modules (clean architecture)
│   ├── catalog/                  # Products, categories, pricing
│   ├── cart/                     # Client-side cart (localStorage)
│   ├── reviews/                  # Reviews, votes, replies
│   └── analytics/                # Dashboard metrics, revenue
├── actions/                      # Server Actions (mutations)
├── lib/                          # Shared utilities (auth, Stripe, Prisma, checkout)
├── hooks/                        # React hooks
└── shared/                       # Domain primitives (Money, DomainError)
```

### Clean Architecture Enforcement (ESLint)

- **Domain**: Pure TypeScript, no framework/IO imports
- **Application**: Use cases, queries, ports — no infrastructure
- **Infrastructure**: Prisma, S3 adapters — no delivery imports
- **Delivery** (`app/`, `actions/`, `components/`): Only imports `@/modules/<feature>` or `@/modules/<feature>/domain`

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 24.x** (`.nvmrc` / `engines` in `package.json`)
- **PostgreSQL ≥ 15** (local or Supabase)
- **Stripe account** (test mode)
- **AWS S3 bucket** (or compatible) for image uploads
- **Google Cloud project** for OAuth

### 1. Clone & Install

```bash
git clone https://github.com/BrenodePaiva/tec-store.git
cd tec-store
npm install
```

### 2. Environment Setup

```bash
cp .env.example .env
# Edit .env with your credentials (see below)
```

**Required `.env` variables:**

```env
# Database (PostgreSQL ≥ 15)
DATABASE_URL="postgresql://user:pass@host:5432/db"
DIRECT_URL="postgresql://user:pass@host:5432/db"  # For Prisma migrations

# Better Auth
BETTER_AUTH_SECRET="openssl rand -base64 32"
BETTER_AUTH_URL="http://localhost:3000"

# Google OAuth (redirect: http://localhost:3000/api/auth/callback/google)
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."

# Stripe
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."

# AWS S3 (public read, CORS for your origin)
AWS_REGION="sa-east-1"
AWS_ACCESS_KEY_ID="..."
AWS_SECRET_ACCESS_KEY="..."
AWS_S3_BUCKET="your-bucket"
AWS_S3_UPLOAD_PREFIX="tec-store"
# Optional: CloudFront/custom domain
AWS_S3_PUBLIC_BASE_URL="https://cdn.yourdomain.com"
```

### 3. Database Setup

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Seed database (products, categories, demo users, reviews, orders)
npx prisma db seed
```

> The seed syncs products to Stripe — requires valid `STRIPE_SECRET_KEY` and network access.

### 4. Local Stripe Webhooks (separate terminal)

```bash
npm run stripe:listen
# Forwards to http://localhost:3000/api/stripe/webhook
```

### 5. Run Development Server

```bash
npm run dev
# Open http://localhost:3000
```

---

## 🧪 Commands

| Command                                   | Description                                              |
| ----------------------------------------- | -------------------------------------------------------- |
| `npm run dev`                             | Start dev server (Turbopack)                             |
| `npm run build`                           | Production build (includes `prisma generate`)            |
| `npm start`                               | Start production server                                  |
| `npm run lint` / `npm run lint:fix`       | ESLint                                                   |
| `npm run format` / `npm run format:check` | Prettier                                                 |
| `npm test`                                | Vitest (unit tests)                                      |
| `npm run test:watch`                      | Vitest watch mode                                        |
| `npx tsc --noEmit`                        | Type-check (run after `dev`/`build` for generated types) |
| `npx prisma migrate dev`                  | Create & apply migration                                 |
| `npx prisma studio`                       | Prisma Studio GUI                                        |

### Pre-commit / Commit Conventions

- **pre-commit**: `lint-staged` (ESLint fix + Prettier)
- **commit-msg**: `commitlint` (Conventional Commits: `feat:`, `fix:`, `refactor:`, etc.)

---

## 💰 Money Handling

All monetary values are stored as **integer minor units (centavos)** — never floats.

```typescript
// src/shared/domain/money.ts
import { money, formatMoney } from '@/shared/domain/money';

const price = money(29990); // R$ 299,90
formatMoney(price); // "R$ 299,90" (pt-BR)
```

---

## 🔐 Admin Access

1. Sign in via Google OAuth on `/login`
2. User must have `role = 'admin'` in database
3. Access `/dashboard` — non-admins receive 404

```sql
-- Promote a user to admin
UPDATE "user" SET role = 'admin' WHERE email = 'your@email.com';
```

---

## 📦 Deployment (Vercel)

```bash
# vercel.json uses custom build script
npm run vercel-build  # prisma generate + migrate deploy (prod) + next build
```

**Required Vercel Environment Variables:** All from `.env` plus:

- `VERCEL_ENV=production` (auto-set)

**Stripe Webhook URL:** `https://your-domain.vercel.app/api/stripe/webhook`

---

## 🧱 Project Structure Details

### Feature Module Example (`src/modules/catalog/`)

```
catalog/
├── domain/                 # Pure domain logic
│   ├── product.ts
│   ├── category.ts
│   ├── pricing.ts          # Discount calculations
│   └── filters.ts
├── application/            # Use cases & queries (ports)
│   ├── queries/
│   │   ├── get-products.ts
│   │   └── get-product-with-images.ts
│   ├── use-cases/
│   │   ├── create-product.ts
│   │   └── create-product-upload-url.ts
│   └── testing/
│       └── fakes.ts        # In-memory fakes for tests
├── infrastructure/         # Prisma adapters
│   └── prisma/
│       ├── product-repository.ts
│       └── category-repository.ts
└── index.ts                # Public API (wires real adapters)
```

---

## 🎨 Design System

- **Tailwind CSS v4** (CSS-first): tokens in `src/app/globals.css`
- **shadcn/ui `base-nova`** on **Base UI** (`@base-ui/react`), not Radix
- **Custom components** in `src/components/ui/` (extends shadcn)
- **Colors**: OKLCH palette, dark-mode only (`.dark` class on `:root`)
- **Fonts**: Inter (UI), Geist Mono (code) via `next/font/google`
- **Toast**: Custom `toast.add({...})` (not Sonner)

---

## 📚 Key Documentation

- [`AGENTS.md`](AGENTS.md) — Architecture rules, commands, conventions for AI agents
- [`DESIGN.md`](DESIGN.md) — Visual identity, tokens, component specs, do's/don'ts
- [`CLAUDE.md`](CLAUDE.md) — Project-specific instructions for Claude

---

## 📄 License

MIT — feel free to use for learning or as a starter.

---

## 🤝 Contributing

1. Fork & create a feature branch
2. Follow Conventional Commits
3. Run `npm run lint && npx tsc --noEmit && npm test` before PR
4. Open PR with description linking to issue (if any)

---

**Built with** ❤️ **using** Next.js 16, React 19, and the modern TypeScript ecosystem.
