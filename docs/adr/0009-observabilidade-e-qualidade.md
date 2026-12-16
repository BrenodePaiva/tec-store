# ADR 0009 — Observabilidade, CI e testes

## Contexto

Falhas em checkout, webhook, reconciliação e sincronização precisavam ser
diagnosticáveis sem expor dados sensíveis, e o projeto não tinha pipeline de
qualidade nem testes de integração/E2E dos fluxos críticos.

## Decisão

- `src/lib/logger.ts` emite logs JSON estruturados (`timestamp`, `level`,
  `message`, `service` e contexto como `flow`). Erros de nível `error` também são
  enviados a um `ErrorReporter` opcional registrado por `setErrorReporter` (ex.:
  Sentry/OTel). IDs são permitidos; nunca logar e-mail, cartão ou payload completo.
- `docs/runbook.md` documenta flows, consultas SQL de monitoramento e respostas a
  incidentes de webhook, pedidos pendentes, outbox e cleanup.
- O gate de qualidade (GitHub Actions, job `verify` do workflow de deploy) roda
  `npm ci`, `prisma migrate deploy` em Postgres 16 de serviço, `lint`,
  `typecheck` e `test:coverage` a cada push na `main` (sem publicar artefato de
  cobertura); não há workflow separado de CI nem execução em push na `develop`.
- Vitest usa `environment: 'node'` com testes colocados; use cases usam fakes em
  memória de cada módulo (`application/testing`) sem banco/rede. Cobertura mínima
  global e por camada (`domain` 85%, `application` 80%) é imposta por
  `vitest.config.mts`. Testes de integração com banco rodam quando
  `TEST_DATABASE_URL` está definido e são pulados caso contrário.
- Playwright cobre smoke da vitrine (`e2e/smoke.spec.ts`) localmente/sob demanda;
  o CI não executa E2E nem Stripe real. Fluxos de checkout Stripe são cobertos por
  testes de use case com gateways fake.

## Consequências

- Regressões de qualidade e de cobertura quebram o CI cedo; migrações são
  verificadas em banco limpo a cada execução.
- Para rodar integração local é preciso um PostgreSQL de teste e
  `TEST_DATABASE_URL`; E2E requer build + app + banco com dados de demo.
- A integração com um coletor de erros externo fica desacoplada no bootstrap.
