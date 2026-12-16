# ADR 0010 — Banco dedicado para testes E2E

## Contexto

O E2E da vitrine (`e2e/smoke.spec.ts`, Playwright) usava o mesmo `DATABASE_URL`
do desenvolvimento, sem isolamento. O seed de produção (`prisma/seed.ts`)
enfileira produtos na outbox e sincroniza com a Stripe de verdade, exigindo rede
e chave válida. O `next build` consulta o banco para pré-renderizar páginas e
preencher caches (`cacheComponents`, `'use cache'`/`cacheLife`), então o banco
de E2E precisa estar migrado e populado **antes** do build. Não havia banco
isolado, seed sem Stripe nem guard contra reset acidental do banco de
desenvolvimento.

## Decisão

- Container Docker Compose único (`compose.yaml`) com PostgreSQL 16 na porta
  `5433` (apenas `127.0.0.1`), expondo dois bancos no mesmo container:
  - `store_e2e` — exclusivo dos testes E2E (Playwright)
  - `store_test` — usado pelos testes de integração do Vitest (`TEST_DATABASE_URL`)
- `shared_preload_libraries=pg_trgm` para que as migrações de trigram funcionem
  sem `CREATE EXTENSION` manual (ADR 0005).
- Seed fixture próprio (`prisma/seed-e2e.ts`): Prisma direto, dados pequenos e
  determinísticos, sem Stripe, sem outbox, sem dependência de rede.
- Guard de segurança (`src/lib/e2e-database.ts`): aceita apenas protocolo
  `postgres:`/`postgresql:`, exige banco não vazio terminado em `_e2e`, lança
  erro em pt-BR caso contrário.
- Script `scripts/e2e.ts`: fluxo completo `reset → seed → build → start → test`.
  Se `E2E_BASE_URL` estiver definido, pula para o Playwright contra a URL
  externa. Troca `.env` por `.env.e2e` durante a execução e restaura no `finally`.
- Porta dedicada `3100` (`E2E_PORT`) para o servidor de E2E, evitando colidir
  com o `npm run dev` da porta 3000.
- `playwright.config.ts` sem `webServer` (o servidor é gerenciado externamente
  pelo script ou pelo desenvolvedor no `test:e2e:only`).
- Sem autenticação no escopo inicial: o smoke não faz login; sessões Better Auth
  para E2E ficam como evolução futura, sem bypass de autenticação na aplicação.

## Consequências

- O desenvolvedor deve subir o container com `docker compose up -d --wait`
  antes de rodar `npm run test:e2e`.
- O ciclo E2E é mais lento (reset + seed + build a cada execução); `E2E_SKIP_BUILD=1`
  permite iteração rápida quando o build já está pronto.
- O banco de desenvolvimento (`DATABASE_URL`, porta 5432) e o
  `store_test` permanecem intactos; o guard `_e2e` impede reset acidental.
- O E2E não cobre Stripe real nem login do Google; esses fluxos seguem cobertos
  por Vitest com fakes.
- Testes mutáveis em paralelo compartilham o mesmo banco `store_e2e`; novos
  testes mutáveis devem usar dados únicos por teste ou rodar em série.
- ADR 0009 (observabilidade/CI/testes) continua válido; o job de E2E no CI é
  opcional (T8 do plano de implementação).
