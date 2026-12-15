# FSW Store (`tec-store`)

Loja virtual construída com Next.js 16 (App Router), React 19, TypeScript,
Tailwind CSS v4, shadcn/ui (Base UI), Prisma 7 + PostgreSQL, Better Auth, Stripe e
AWS S3.

O projeto tem duas áreas com layouts raiz separados: a vitrine `(shop)` e o painel
administrativo `(admin)`. O checkout usa Stripe Checkout hospedado, com preços e
estoque validados no servidor, idempotência por tentativa e sincronização de
catálogo com a Stripe via outbox no banco.

## Requisitos

- Node.js 22+ e npm (`package-lock.json`)
- PostgreSQL >= 15
- Stripe CLI (opcional, para webhooks locais)
- Conta/credenciais AWS S3 para uploads de imagens

## Setup local

```bash
cp .env.example .env
# edite .env com DATABASE_URL, Better Auth, Google OAuth, Stripe, S3 e CRON_SECRET
npx prisma migrate dev
npx prisma generate
npx prisma db seed
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

> O seed enfileira todos os produtos ativos na outbox e sincroniza com a Stripe;
> portanto exige `STRIPE_SECRET_KEY` válido e acesso à rede. Para dados de
> demonstração adicionais (avaliações e pedidos): `npm run seed:demo`.

## Variáveis de ambiente

A validação é feita por Zod em `src/lib/env.ts` (`getServerEnv()`), falhando na
primeira leitura com a lista de variáveis inválidas. Consulte `.env.example`.

| Variável                                      | Obrigatória | Uso                                                         |
| --------------------------------------------- | ----------- | ----------------------------------------------------------- |
| `DATABASE_URL`                                | sim         | Conexão PostgreSQL                                          |
| `BETTER_AUTH_SECRET`                          | sim         | Segredo do Better Auth                                      |
| `BETTER_AUTH_URL`                             | sim         | URL base do app (Better Auth e fallback das URLs do Stripe) |
| `APP_URL`                                     | não         | URL pública da loja para URLs de retorno do Stripe          |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`   | sim         | Login Google                                                |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | sim         | Checkout, webhook e outbox                                  |
| `AWS_REGION` / `AWS_S3_BUCKET`                | sim         | Upload de imagens                                           |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | não\*       | Credenciais S3 (ou role/credenciais padrão do ambiente)     |
| `AWS_S3_UPLOAD_PREFIX`                        | não         | Prefixo das chaves no bucket (padrão `uploads`)             |
| `AWS_S3_PUBLIC_BASE_URL`                      | não         | Base pública/CDN das imagens                                |
| `CRON_SECRET`                                 | não\*\*     | Bearer token dos endpoints de cron                          |

\* Necessárias quando não há credenciais padrão do ambiente AWS.
\*\* Sem `CRON_SECRET`, os endpoints de cron respondem 401; defina em produção.

## Scripts

| Script                  | Descrição                                            |
| ----------------------- | ---------------------------------------------------- |
| `npm run dev`           | Servidor de desenvolvimento                          |
| `npm run build`         | Build de produção                                    |
| `npm start`             | Servidor de produção                                 |
| `npm run lint`          | ESLint (inclui fronteiras de módulos)                |
| `npm run lint:fix`      | ESLint com correção automática                       |
| `npm run typecheck`     | `tsc --noEmit`                                       |
| `npm run format`        | Prettier em todo o repositório                       |
| `npm test`              | Vitest (unitários)                                   |
| `npm run test:watch`    | Vitest em modo watch                                 |
| `npm run test:coverage` | Vitest com cobertura e thresholds                    |
| `npm run test:e2e`      | Playwright (smoke da vitrine; requer app buildado)   |
| `npm run stripe:listen` | Encaminha webhooks locais para `/api/stripe/webhook` |
| `npm run seed:demo`     | Seed de avaliações e pedidos de demonstração         |

## Testes e qualidade

- **Unitários**: `npm test` (Vitest, `environment: 'node'`). Use cases usam fakes
  em memória de cada módulo, sem banco ou rede.
- **Cobertura**: `npm run test:coverage` aplica thresholds de `vitest.config.mts`.
- **Integração com banco**: testes marcados com `describe.skipIf(!TEST_DATABASE_URL)`
  validam constraints e índices. Execute com um PostgreSQL limpo:

  ```bash
  TEST_DATABASE_URL="postgresql://user:password@localhost:5432/store_test" \
    npx vitest run
  ```

  Antes rode `DATABASE_URL=$TEST_DATABASE_URL npx prisma migrate deploy`.

- **E2E**: `npm run build && npm run test:e2e` inicia o app e executa
  `e2e/smoke.spec.ts` (Playwright/Chromium). Não cobre Stripe real.
- **CI**: `.github/workflows/ci.yml` sobe PostgreSQL 16, aplica migrações e roda
  lint, typecheck, cobertura e build em cada push/PR.

## Fluxo Stripe e crons

1. Gere um pedido pela loja (carrinho → finalizar compra) com usuário logado.
2. Para webhooks locais, em outro terminal:

   ```bash
   npm run stripe:listen
   ```

   Eventos tratados: `checkout.session.completed`,
   `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`, `checkout.session.expired` e eventos de
   `payment_intent` correlatos. Eventos duplicados são ignorados pelo ledger
   `stripe_webhook_events`.

3. Pedidos `PENDING` recentes também são reconciliados de forma limitada na
   leitura (Meus pedidos, painel admin e página de sucesso). A página de sucesso
   só limpa o carrinho após confirmar o pagamento no servidor.

Endpoints de cron (protegidos por `Authorization: Bearer $CRON_SECRET`):

- `GET|POST /api/cron/stripe-sync` — processa a outbox `stripe_sync_outbox`
  (sincroniza/arquiva produtos e preços na Stripe). Agende com frequência (ex.:
  a cada 5 minutos).
- `GET|POST /api/cron/cleanup-images` — remove uploads S3 órfãos com mais de 24h.
  Agende diariamente.

Exemplo:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/stripe-sync
```

## Migrações e deploy

- Desenvolvimento: `npx prisma migrate dev`.
- CI/produção: `npx prisma migrate deploy` antes de iniciar o app; `prisma
generate` roda no `postinstall` (ou manualmente `npx prisma generate`).
- Build: `npm run build`; deploy: `npm start` (ou plataforma compatível com Next).
- Configure todas as variáveis obrigatórias (a aplicação falha cedo se faltar
  alguma), `APP_URL` com o domínio público HTTPS e `CRON_SECRET` para os crons.
- Agende chamadas aos endpoints de cron no provedor (ex.: Vercel Cron, GitHub
  Actions, cron do servidor) enviando o header `Authorization: Bearer $CRON_SECRET`.
- O bucket S3 precisa de leitura pública (ou CDN em `AWS_S3_PUBLIC_BASE_URL`),
  CORS para POST do domínio da loja e permissões de `PutObject` via POST,
  `ListBucket` sob o prefixo e `DeleteObject`.

## Arquitetura e documentação

- `AGENTS.md` — convenções, fronteiras de módulos, comandos e padrões do projeto.
- `docs/adr/` — decisões registradas (checkout/idempotência, estoque, outbox
  Stripe, reconciliação de pedidos, cache/busca, convenção monetária, auth/env,
  uploads S3, observabilidade/CI).
- `docs/runbook.md` — monitoramento, consultas SQL e resposta a incidentes.
- `src/modules/` — módulos de domínio (`catalog`, `checkout`, `orders`, `reviews`,
  `cart`, `analytics`) com camadas `domain`, `application` e `infrastructure`.
- `src/lib/` — infraestrutura compartilhada (env, prisma, auth, stripe, logger).
