# ADR 0007 — Autorização em server actions e validação de ambiente

## Contexto

Server actions administrativas não verificavam autorização na origem, o proxy
apenas checava presença de cookie e variáveis de ambiente eram lidas diretamente
por todo o código. Regras de negócio também vazavam para `src/lib`.

## Decisão

- Toda server action começa por uma verificação de autenticação: `requireAdmin()`
  para admin (retorna 404 para não-admin) ou `requireSession()` para usuários.
  Um teste guardrail (`src/actions/server-actions-guardrail.test.ts`) falha se
  alguma action exportada não chamar `requireAdmin`/`requireSession`/`getSession`.
- `src/proxy.ts` é apenas middleware de UX para `/dashboard/*` (cookie presente);
  a autorização real é feita no servidor por `requireAdmin()`.
- A validação de ambiente fica em `src/lib/env.ts` com Zod (`serverEnvSchema` e
  `assetEnvSchema`), exposta por `getServerEnv()`/`env` com cache lazy e
  `parseServerEnv`/`parseAssetEnv` testáveis. `APP_URL` é validado como URL HTTP(S)
  opcional; `CRON_SECRET` protege endpoints de cron.
- `src/lib` contém apenas infraestrutura compartilhada e composição (Prisma,
  Stripe, auth, logger, env, S3). O ESLint impede `src/lib` de importar camadas
  `application`/`infrastructure` de módulos, além das fronteiras
  domain/application/infrastructure/delivery já existentes.

## Consequências

- Novas actions nascem protegidas e o guardrail de testes impede regressões.
- Configuração inválida falha cedo com mensagens claras; novas variáveis devem ser
  adicionadas ao schema, `.env.example` e CI.
- Regras de negócio novas devem viver em `src/modules/<feature>`, não em `lib`.
