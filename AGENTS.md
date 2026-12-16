# AGENTS.md

## Stack & layout

- Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS v4, shadcn/ui (`base-nova` on Base UI), Prisma 7 + PostgreSQL, Better Auth, Stripe, AWS S3.
- npm only (`package-lock.json`). App code lives in `src/`.
- There is no `src/app/layout.tsx`; `(shop)` and `(admin)` are separate root layouts, each rendering `<html lang="pt-BR">`. Put pages in the correct group.
- Feature modules live in `src/modules/`: `catalog`, `checkout`, `orders`, `reviews`, `cart`, `analytics`.
- `README.md` describes setup, scripts, testing, deploy/migrations and cron; `docs/adr/` records architecture decisions; `docs/runbook.md` covers payment incidents.

## Commands

- `npm run dev` / `npm run build` / `npm start`
- `npm run lint` / `npm run lint:fix`
- `npm run format` / `npm run format:check`
- `npm run typecheck` (`tsc --noEmit`) — on a fresh clone run `npm run dev` or `npm run build` first so Next generates `next-env.d.ts` and `.next/types`; `PageProps`/`LayoutProps` are global generated types.
- `npm test` (`vitest run`) / `npm run test:watch` / `npm run test:coverage` (thresholds enforced)
- `npm run test:e2e` (full E2E flow: reset → seed → build → Playwright on port 3100; requires Docker container `postgres-test` on port 5433)
- `npm run test:e2e:only` (just Playwright; database/build must already be prepared or use `E2E_BASE_URL`)
- Single file: `npx vitest run src/modules/cart/domain/cart.test.ts`
- Single test: `npx vitest run <file> -t "<name>"`
- Before finishing: `npm run lint && npm run typecheck && npm test` (also `npm run build` when touching routing/caching, and `npm run test:coverage` when changing core logic).
- Git hooks: pre-commit runs `lint-staged` (ESLint fix + Prettier); commit-msg runs commitlint. Use Conventional Commits (`feat:`, `fix:`, `refactor:`...).
- After code changes update the knowledge graph: `graphify update .`.

## Setup

- `cp .env.example .env`, then fill PostgreSQL (`DATABASE_URL`, PG >= 15), Better Auth (`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`), `APP_URL`, Google OAuth, Stripe (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`), S3 and `CRON_SECRET`. All required server variables are validated by `src/lib/env.ts` on first access.
- Three database URLs exist: `DATABASE_URL` (dev, port 5432), `TEST_DATABASE_URL` (integration, port 5433 `/store_test`), `E2E_DATABASE_URL` (E2E, port 5433 `/store_e2e`). E2E/testing URLs are tooling-only, not validated by the app.
- `npx prisma migrate dev` then `npx prisma generate` for local development; `npx prisma migrate deploy` in CI/production. `postinstall` already runs `prisma generate`.
- Seed with `npx prisma db seed`. The seed enqueues all active products in the Stripe outbox and drains it, so it needs a valid `STRIPE_SECRET_KEY` and network access (it throws if any sync fails).
- For E2E: `docker compose up -d --wait` (starts `store_e2e` and `store_test` on port 5433), `npx playwright install chromium`, then `npm run test:e2e`.
- For local Stripe webhooks: `npm run stripe:listen` (requires Stripe CLI) in a separate terminal.
- Cron endpoints require `Authorization: Bearer $CRON_SECRET`: `GET|POST /api/cron/stripe-sync` drains the Stripe outbox; `GET|POST /api/cron/cleanup-images` removes orphan S3 uploads older than 24h. Schedule both in production.

## Architecture (enforced by ESLint)

- Feature modules: `src/modules/<feature>/{domain,application,infrastructure}` + `index.ts`.
  - `domain/`: pure; no React/Next/Prisma/IO.
  - `application/`: ports, queries, use-cases; no framework or infrastructure imports. Inject ports via deps objects.
  - `infrastructure/`: Prisma/S3/Stripe adapters; may not import delivery.
  - `index.ts`: public API; wire real adapters here.
- Delivery (`src/app`, `src/actions`, `src/components`) may import `@/modules/<feature>` or `@/modules/<feature>/domain`; never `application/` or `infrastructure/` internals.
- `src/lib` is shared infrastructure/composition only (Prisma, auth, Stripe client, S3/env/logger). ESLint forbids `src/lib/**` from importing module `application`/`infrastructure`; business rules belong in `src/modules/<feature>`.
- Server-only modules (`catalog`, `checkout`, `orders`, `reviews`, ...) must not be imported into client components. `@/modules/cart` is `'use client'` and stores the cart in localStorage — there is no server cart.
- Map Prisma rows to domain/read-model types in infrastructure; don't leak Prisma types into UI/application.
- Use-case tests use in-memory fakes per module (`src/modules/<feature>/application/testing/`); no DB or network. Optional DB integration tests run when `TEST_DATABASE_URL` is set (`prisma migrate deploy` first) and are skipped otherwise.

## Data & caching

- Catalog page reads go through `src/app/_queries/catalog.ts` (`'use cache'`, `cacheLife('hours')`, tags `products`/`categories`), not directly to `@/modules/catalog`.
- Search normalizes the query before caching (`src/modules/catalog/domain/search.ts`: trim/lowercase/collapse, max 120 chars/5 terms) and uses a short-lived cached wrapper keyed by the normalized query. Search is capped (default 24, max 48); storefront listings are capped in `domain/limits.ts` (home 12, offers/category/default 24, static product params 50). Keep UI notices when lists are capped.
- Search indexes are PostgreSQL `pg_trgm` partial GIN indexes on active `Product.name`/`description` (migration `20261215125000_add_catalog_search_trigram_indexes`).
- Catalog mutations in server actions must invalidate caches via `src/actions/_shared/cache.ts` helpers (`updateTag('products' | 'categories' | 'reviews')` + `revalidatePath(...)`).
- Prisma client is generated into `src/generated/prisma` (gitignored) and imported as `@/generated/prisma/client`. Run `npx prisma generate` after schema changes; schema/config live in `prisma/schema.prisma` and `prisma.config.ts`.
- Money is integer minor units (`{ amount, currency: 'BRL' }`, centavos): DB columns (`Product.basePrice`, `orders.amount`, `order_items.unitPrice/subtotal`) are `Int`. Use helpers in `src/shared/domain/money.ts`; never floats for prices. CHECK constraints enforce ranges; see `docs/adr/0006-convencao-monetaria.md`.
- Expected business failures throw `DomainError` from `src/shared/domain/errors.ts`; infrastructure maps Prisma errors, server actions translate to pt-BR messages.

## Auth, checkout & Stripe

- `src/proxy.ts` is Next 16's middleware/proxy. It only checks that a session cookie exists for `/dashboard/*`; it is not authorization.
- Real admin auth is `requireAdmin()` in `src/lib/auth-guard.ts` (role `admin`; non-admins get 404). Daily user actions use `requireSession()`. Every exported server action must start with an auth check; `src/actions/server-actions-guardrail.test.ts` enforces this. Validate payloads with Zod and return structured pt-BR errors.
- Checkout (`src/modules/checkout`): action validates IDs/quantities/key with Zod, recalculates prices server-side with `Money`, uses per-attempt `idempotencyKey`, persists `Order` as `PENDING` before creating the Stripe session, compensates to `FAILED` on gateway failure, and derives success/cancel URLs from `APP_URL`/`BETTER_AUTH_URL` (success URL carries `session_id={CHECKOUT_SESSION_ID}`). Success page verifies ownership/status server-side before clearing the cart.
- Stock is not reserved; it is decremented atomically with webhook confirmation when an order transitions to `PAID` (guarded `updateMany`, skipped with warn if insufficient/deleted). See `docs/adr/0002-modelo-de-estoque.md`.
- Stripe webhook `POST /api/stripe/webhook` is a thin adapter over `handleStripeEvent` in `src/modules/orders`; it deduplicates events in `stripe_webhook_events` and applies status/stock in one transaction.
- Missed pending-order updates are reconciled on read in a bounded way (`reconcilePendingOrders`: last 24h, max 10 orders, 5 concurrent, 3s timeout) from order queries and checkout confirmation. Admin orders paginate in DB; user orders are capped at 50.
- Catalog↔Stripe sync uses the DB outbox `stripe_sync_outbox`: product mutations enqueue `SYNC`/`ARCHIVE` in the same Prisma transaction, drained via `after()`, admin retry and cron with exponential backoff. See `docs/adr/0003-outbox-stripe.md`.

## Storage, env & observability

- S3 uploads use presigned POST with policy enforcing max 5 MB and allowed `image/*` content types. Actions return `{ uploadUrl, fields, publicUrl }`; clients submit FormData to the URL. Orphan uploads >24h are cleaned by cron. See `docs/adr/0008-uploads-s3-e-limpeza.md`.
- Server env is accessed through `getServerEnv()`/`env` from `src/lib/env.ts` (Zod-validated); new variables must be added there, to `.env.example`, and to `.github/workflows/ci.yml`. `APP_URL` is optional and falls back to `BETTER_AUTH_URL` for Stripe return URLs; `CRON_SECRET` must be set for cron routes.
- Logs use `logger` from `src/lib/logger.ts` (JSON with `flow` context; `setErrorReporter` hooks external reporters). Never log PII or full Stripe payloads. See `docs/runbook.md` for monitored flows and incident SQL.

## UI and Design

- Tailwind v4 is CSS-first: theme tokens live in `src/app/globals.css`; there is no `tailwind.config.*`.
- shadcn/ui style is `base-nova` built on Base UI (`@base-ui/react`), not Radix. Components live in `src/components/ui`.
- Use the custom toast (`import { toast } from '@/components/ui/toast'`, `toast.add({...})`), not sonner.
- Remote image hosts are allow-listed in `next.config.ts` (`utfs.io` plus the S3 public host); add new hosts there.
- User-facing copy and validation messages are Brazilian Portuguese; displayed brand is "FSW Store".

For any UI-related task:

1. Read `DESIGN.md` before implementing the interface.
2. Treat `DESIGN.md` as the source of truth for the project's visual identity.
3. Use UI/UX Pro Max for UX, accessibility, usability, responsiveness,
   interaction patterns and design decisions not explicitly defined in
   `DESIGN.md`.
4. If UI/UX Pro Max conflicts with `DESIGN.md`, follow `DESIGN.md`.
5. Reuse existing components and patterns whenever possible.
6. For decisions not defined in `DESIGN.md`, use the recommendations
   from `ui-ux-pro-max`.

## Testing & conventions

- Vitest uses `environment: 'node'` and only includes `src/**/*.test.ts`; tests are colocated. Add tests next to the domain/application code.
- Coverage thresholds in `vitest.config.mts` cover `domain`, `application` and `shared` (80–85% statements/lines, 65–70% branches); generated Prisma code and static UI are excluded.
- DB integration tests use `TEST_DATABASE_URL` (CI provides a Postgres 16 service and runs `npx prisma migrate deploy` before tests). Playwright smoke lives in `e2e/` and is run on demand.
- ESLint enforces import order: `react`, `next`, packages, `@/`, parent, sibling, index, with blank lines between groups. Run `npm run lint:fix`.
- Prettier: single quotes, trailing commas, 100 columns, Tailwind class sorting. Run `npm run format`.

## Codebase graph

- `graphify-out/` exists. For codebase questions prefer `graphify query "<question>"`, `graphify path "<A>" "<B>"`, `graphify explain "<concept>"`; run `graphify update .` after code changes.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:

- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
