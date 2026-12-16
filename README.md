# FSW Store (`tec-store`)

Loja virtual construída com Next.js 16 (App Router), React 19, TypeScript,
Tailwind CSS v4, shadcn/ui (Base UI), Prisma 7 + PostgreSQL, Better Auth, Stripe e
AWS S3.

O projeto tem duas áreas com layouts raiz separados: a vitrine `(shop)` e o painel
administrativo `(admin)`. O checkout usa Stripe Checkout hospedado, com preços e
estoque validados no servidor, idempotência por tentativa e sincronização de
catálogo com a Stripe via outbox no banco.

## Funcionalidades

### Loja (vitrine)

| Funcionalidade | Descrição                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| **Home**       | Banners, grade de categorias, carrossel de ofertas em destaque e grade do catálogo                      |
| **Categorias** | Grade de produtos, navegação com breadcrumb e metadados de SEO                                          |
| **Produto**    | Galeria de imagens, adicionar ao carrinho, avaliações com votos úteis, respostas da loja e recomendados |
| **Ofertas**    | Página dedicada com todos os produtos em promoção                                                       |
| **Busca**      | Busca full-text no catálogo (índices trigram no PostgreSQL)                                             |
| **Carrinho**   | Persistente no navegador (localStorage), sheet lateral e controle de quantidade                         |
| **Checkout**   | Stripe Checkout hospedado (cartão + Pix), pagamento assíncrono e reconciliação por webhook              |
| **Pedidos**    | Histórico, status e detalhes dos pedidos                                                                |
| **Avaliações** | Estrelas, votos de utilidade, respostas da loja e verificação de compra                                 |
| **Login**      | OAuth Google via Better Auth                                                                            |

### Painel administrativo

| Funcionalidade | Descrição                                                                                                               |
| -------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**  | Gráficos de receita, KPIs, saúde de pagamentos, top produtos/clientes, receita por categoria e alertas de estoque baixo |
| **Produtos**   | CRUD com upload de imagens (S3), sincronização de preços na Stripe, descontos e estoque                                 |
| **Categorias** | CRUD com upload de imagem                                                                                               |
| **Pedidos**    | Listagem paginada com filtros de status e detalhes                                                                      |
| **Avaliações** | Moderação (publicar/ocultar), respostas da loja e visão geral de votos úteis                                            |
| **Analytics**  | Tendências de receita, desempenho de produtos e insights de clientes (seletor de período)                               |

## Capturas de tela

### Home

![Home](docs/screenshots/home.png)

### Ofertas

![Ofertas](docs/screenshots/offers.png)

### Categoria (Mouses)

![Categoria Mouses](docs/screenshots/categorymouses.png)

### Detalhe do produto

![Detalhe do produto](docs/screenshots/productlogitech-mx-master-3s.png)

### Busca

![Busca](docs/screenshots/search.png)

### Dashboard administrativo

![Dashboard administrativo](docs/screenshots/dashboard.png)

### Produtos no painel administrativo

![Produtos no painel administrativo](docs/screenshots/dashboardproducts.png)

## Requisitos

- Node.js 24.x (`engines` em `package.json`) e npm (`package-lock.json`)
- PostgreSQL >= 15
- Stripe CLI (opcional, para webhooks locais)
- Conta/credenciais AWS S3 para uploads de imagens
- Docker e Docker Compose (para bancos de testes E2E e integração)

## Setup local

```bash
cp .env.example .env
# edite .env com DATABASE_URL, Better Auth, Google OAuth, Stripe, S3 e CRON_SECRET
npx prisma migrate dev
npx prisma generate
npx prisma db seed
npm run dev
```

### Bancos de testes (Docker Compose)

O projeto usa um container PostgreSQL dedicado na porta **5433** para isolar os bancos de testes do banco de desenvolvimento (porta 5432). O container sobe dois bancos:

- `store_e2e` — banco exclusivo dos testes E2E (Playwright)
- `store_test` — banco usado pelos testes de integração do Vitest

```bash
# Subir o container (uma vez, ou quando cair)
docker compose up -d --wait

# Parar mantendo os dados
docker compose down

# Apagar volumes (reset total dos bancos de testes)
docker compose down -v
```

As variáveis `E2E_DATABASE_URL`, `TEST_DATABASE_URL` e `E2E_PORT` são configuradas no `.env` a partir do `.env.example` e apontam para esse container.

Acesse [http://localhost:3000](http://localhost:3000).

> O seed enfileira todos os produtos ativos na outbox e sincroniza com a Stripe;
> portanto exige `STRIPE_SECRET_KEY` válido e acesso à rede. Para dados de
> demonstração adicionais (avaliações e pedidos): `npm run seed:demo`.

## Variáveis de ambiente

A validação é feita por Zod em `src/lib/env.ts` (`getServerEnv()`), falhando na
primeira leitura com a lista de variáveis inválidas. Consulte `.env.example`.

### Variáveis de runtime (aplicação)

| Variável                                      | Obrigatória | Uso                                                                                          |
| --------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                | sim         | Conexão PostgreSQL (desenvolvimento/produção)                                                |
| `DIRECT_URL`                                  | não         | Conexão direta/session pooler usada pelo CLI do Prisma (migrações); fallback: `DATABASE_URL` |
| `BETTER_AUTH_SECRET`                          | sim         | Segredo do Better Auth                                                                       |
| `BETTER_AUTH_URL`                             | sim         | URL base do app (Better Auth e fallback das URLs do Stripe)                                  |
| `APP_URL`                                     | não         | URL pública da loja para URLs de retorno do Stripe                                           |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`   | sim         | Login Google                                                                                 |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | sim         | Checkout, webhook e outbox                                                                   |
| `AWS_REGION` / `AWS_S3_BUCKET`                | sim         | Upload de imagens                                                                            |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | não\*       | Credenciais S3 (ou role/credenciais padrão do ambiente)                                      |
| `AWS_S3_UPLOAD_PREFIX`                        | não         | Prefixo das chaves no bucket (padrão `uploads`)                                              |
| `AWS_S3_PUBLIC_BASE_URL`                      | não         | Base pública/CDN das imagens                                                                 |
| `CRON_SECRET`                                 | não\*\*     | Bearer token dos endpoints de cron                                                           |

### Variáveis de tooling de testes (não validadas pela aplicação)

| Variável            | Obrigatória | Uso                                                              |
| ------------------- | ----------- | ---------------------------------------------------------------- |
| `E2E_DATABASE_URL`  | para E2E    | Banco `store_e2e` na porta 5433; usado pelo script `test:e2e`    |
| `TEST_DATABASE_URL` | para Vitest | Banco `store_test` na porta 5433; usado por testes de integração |
| `E2E_PORT`          | não         | Porta do servidor de E2E (padrão `3100`)                         |
| `E2E_BASE_URL`      | não         | URL externa para rodar Playwright sem subir servidor local       |
| `E2E_SKIP_BUILD`    | não         | `1` para pular build no `test:e2e` (iteração rápida)             |

\* Necessárias quando não há credenciais padrão do ambiente AWS.
\*\* Sem `CRON_SECRET`, os endpoints de cron respondem 401; defina em produção.

## Scripts

| Script                      | Descrição                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------- |
| `npm run dev`               | Servidor de desenvolvimento                                                         |
| `npm run build`             | Build de produção (`prisma generate` + `next build`)                                |
| `npm run vercel-build`      | Build usado pela Vercel: `prisma generate` + `migrate deploy` (prod) + `next build` |
| `npm start`                 | Servidor de produção                                                                |
| `npm run lint`              | ESLint (inclui fronteiras de módulos)                                               |
| `npm run lint:fix`          | ESLint com correção automática                                                      |
| `npm run typecheck`         | `next typegen` + `tsc --noEmit`                                                     |
| `npm run format`            | Prettier em todo o repositório                                                      |
| `npm test`                  | Vitest (unitários)                                                                  |
| `npm run test:watch`        | Vitest em modo watch                                                                |
| `npm run test:coverage`     | Vitest com cobertura e thresholds                                                   |
| `npm run test:e2e`          | **Fluxo completo E2E**: reset → seed → build → Playwright (porta 3100)              |
| `npm run test:e2e:only`     | Apenas Playwright (banco/build já preparados ou `E2E_BASE_URL` externo)             |
| `npm run stripe:listen`     | Encaminha webhooks locais para `/api/stripe/webhook`                                |
| `npm run seed:demo`         | Seed de avaliações e pedidos de demonstração (banco de desenvolvimento)             |
| `npm run db:migrate:deploy` | Aplica migrações pendentes (`prisma migrate deploy`)                                |

## Testes e qualidade

- **Unitários**: `npm test` (Vitest, `environment: 'node'`). Use cases usam fakes
  em memória de cada módulo, sem banco ou rede.
- **Cobertura**: `npm run test:coverage` aplica thresholds de `vitest.config.mts`.
- **Integração com banco**: testes marcados com `describe.skipIf(!TEST_DATABASE_URL)`
  validam constraints e índices. Execute com o container de testes:

  ```bash
  docker compose up -d --wait
  TEST_DATABASE_URL="postgresql://store:store@localhost:5433/store_test" \
    npx vitest run
  ```

  Antes rode `DATABASE_URL=$TEST_DATABASE_URL npx prisma migrate deploy`.

- **E2E (Playwright)**:

  ```bash
  # 1. Subir container de testes (uma vez)
  docker compose up -d --wait

  # 2. Instalar Chromium (uma vez)
  npx playwright install chromium

  # 3. Fluxo completo: reset → seed → build → testes
  npm run test:e2e
  ```

  O script `test:e2e`:
  1. Valida `E2E_DATABASE_URL` (banco deve terminar em `_e2e` — guard de segurança)
  2. `prisma migrate reset --force --skip-seed` no `store_e2e`
  3. Executa o seed fixture `prisma/seed-e2e.ts` (dados determinísticos, sem Stripe)
  4. Remove `.next` (build limpo)
  5. `npm run build` com `DATABASE_URL=$E2E_DATABASE_URL` (pré-render usa dados do fixture)
  6. Sobe o servidor na porta `3100` (`E2E_PORT`) com `BETTER_AUTH_URL`/`APP_URL` locais
  7. Executa `playwright test` contra o servidor E2E

  Para rodar apenas os testes Playwright com banco/build já prontos:

  ```bash
  npm run test:e2e:only
  ```

  Para rodar contra um deploy/preview externo (sem subir servidor local):

  ```bash
  E2E_BASE_URL=https://preview.exemplo.com npm run test:e2e
  ```

- **CI/Deploy**: `.github/workflows/deploy.yml` roda o gate de qualidade na
  `main` (PostgreSQL 16 de serviço, `prisma migrate deploy`, lint, typecheck e
  `test:coverage`) e depois publica na Vercel (ver "Migrações e deploy" abaixo).
  Push na `develop` não dispara workflow; rode localmente `npm run lint`,
  `npm run typecheck` e `npm test` antes do merge.

### Resumo das três URLs de banco

| Variável            | Banco        | Porta | Uso                           |
| ------------------- | ------------ | ----- | ----------------------------- |
| `DATABASE_URL`      | (seu dev)    | 5432  | Desenvolvimento e produção    |
| `TEST_DATABASE_URL` | `store_test` | 5433  | Testes de integração (Vitest) |
| `E2E_DATABASE_URL`  | `store_e2e`  | 5433  | Testes E2E (Playwright)       |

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
- **Vercel**: o `vercel.json` define `regions: ["iad1"]` e
  `buildCommand: npm run vercel-build`; o script `scripts/vercel-build.sh` roda
  `prisma generate`, depois `prisma migrate deploy` quando `VERCEL_ENV=production`
  e por fim `next build`. O CLI do Prisma usa `DIRECT_URL` (conexão
  direta/session pooler) com fallback para `DATABASE_URL`; o Prisma Client em
  runtime usa `DATABASE_URL` com pool ajustado para build/serverless
  (`src/lib/prisma.ts`).
- Configure todas as variáveis obrigatórias (a aplicação falha cedo se faltar
  alguma), `APP_URL` com o domínio público HTTPS e `CRON_SECRET` para os crons.
- Os endpoints de cron são chamados pelo workflow `.github/workflows/cron.yml`
  (`stripe-sync` a cada 5 minutos, `cleanup-images` diariamente às 04:30 UTC),
  enviando o header `Authorization: Bearer $CRON_SECRET`.
- O bucket S3 precisa de leitura pública (ou CDN em `AWS_S3_PUBLIC_BASE_URL`),
  CORS para POST do domínio da loja e permissões de `PutObject` via POST,
  `ListBucket` sob o prefixo e `DeleteObject`.

### GitHub Actions (deploy e crons)

O deploy de produção usa a Vercel via CLI e é automatizado por dois workflows:

- **`.github/workflows/deploy.yml`** — dispara em push na `main` e manualmente
  (`workflow_dispatch`). O job `verify` roda lint, typecheck e `test:coverage`
  (com Postgres 16 de serviço); só depois o job `deploy` aplica `prisma migrate
deploy` no banco de produção e publica na Vercel com `vercel build --prod` +
  `vercel deploy --prebuilt --prod`.
- **`.github/workflows/cron.yml`** — agenda os endpoints de cron da aplicação:
  `stripe-sync` a cada 5 minutos e `cleanup-images` diariamente às 04:30 UTC. O
  disparo manual roda os dois (os endpoints são idempotentes).

Configuração necessária no repositório (GitHub):

| Nome                | Tipo     | Uso                                                                            |
| ------------------- | -------- | ------------------------------------------------------------------------------ |
| `VERCEL_TOKEN`      | secret   | Autenticação da CLI da Vercel                                                  |
| `VERCEL_ORG_ID`     | secret   | ID do time/conta na Vercel                                                     |
| `VERCEL_PROJECT_ID` | secret   | ID do projeto na Vercel                                                        |
| `DATABASE_URL`      | secret   | Banco de produção (`prisma generate` no postinstall e `prisma migrate deploy`) |
| `CRON_SECRET`       | secret   | Bearer token dos endpoints de cron (mesmo valor da app)                        |
| `PROD_URL`          | variable | URL pública da loja (ex.: `https://loja.example.com`)                          |

Observações:

- As variáveis de runtime da app (Stripe, Google, S3, Better Auth etc.) ficam no
  painel da Vercel (environment Production); o `vercel pull` do workflow as baixa
  para o build. O secret `DATABASE_URL` do GitHub deve apontar para o mesmo banco
  de produção configurado na Vercel.
- O banco de produção precisa aceitar conexões dos runners do GitHub (migrações e
  pré-render do build rodam no runner). Se usar allowlist de IP, adicione o range
  dos runners ou mova a migração para o build command da Vercel.
- O GitHub pode atrasar workflows agendados sob carga e desativá-los após 60 dias
  sem atividade no repositório; para precisão maior, migre os crons para o
  Vercel Cron (`vercel.json`).
- O webhook da Stripe deve apontar para `https://<domínio>/api/stripe/webhook`
  no painel da Stripe.

## Acesso administrativo

1. Faça login com Google OAuth em `/login`
2. O usuário precisa ter `role = 'admin'` no banco
3. Acesse `/dashboard` — usuários sem a role recebem 404

```sql
-- Promover um usuário a admin
UPDATE "user" SET role = 'admin' WHERE email = 'your@email.com';
```

## Convenção monetária

Todos os valores monetários são armazenados em **unidades inteiras menores
(centavos)** — nunca em ponto flutuante. Regra registrada em
`docs/adr/0006-convencao-monetaria.md`.

```typescript
// src/shared/domain/money.ts
import { money, formatMoney } from '@/shared/domain/money';

const price = money(29990); // R$ 299,90
formatMoney(price); // "R$ 299,90" (pt-BR)
```

## Design system

- **Tailwind CSS v4** (CSS-first): tokens em `src/app/globals.css`
- **shadcn/ui `base-nova`** sobre **Base UI** (`@base-ui/react`), não Radix
- **Componentes** em `src/components/ui/` (extensões dos do shadcn)
- **Cores**: paleta OKLCH; tema definido nos tokens de `:root`
- **Fontes**: Inter (UI) e Geist Mono (código) via `next/font/google`
- **Toast**: helper próprio `toast.add({...})` (não usa Sonner)

## Arquitetura e documentação

- `AGENTS.md` — convenções, fronteiras de módulos, comandos e padrões do projeto.
- `docs/adr/` — decisões registradas (checkout/idempotência, estoque, outbox
  Stripe, reconciliação de pedidos, cache/busca, convenção monetária, auth/env,
  uploads S3, observabilidade/CI, banco de testes E2E).
- `docs/runbook.md` — monitoramento, consultas SQL e resposta a incidentes.
- `src/modules/` — módulos de domínio (`catalog`, `checkout`, `orders`, `reviews`,
  `cart`, `analytics`) com camadas `domain`, `application` e `infrastructure`.
  O ESLint impõe as fronteiras: `domain` puro, `application` sem infraestrutura,
  `infrastructure` sem delivery, e delivery importando só `@/modules/<feature>`
  (ou `/domain`).
- `src/lib/` — infraestrutura compartilhada (env, prisma, auth, stripe, logger).

## Licença

Este projeto está licenciado sob a Licença MIT — veja [LICENSE](LICENSE).

## Contribuições

1. Faça um fork e crie uma branch de feature
2. Siga Conventional Commits (`feat:`, `fix:`, `refactor:` etc.)
3. Rode `npm run lint && npm run typecheck && npm test` antes do PR
4. Abra o PR descrevendo a mudança
