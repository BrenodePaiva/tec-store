# ADR 0003 — Sincronização de catálogo com Stripe via outbox

## Contexto

Mutações de produto chamavam a API do Stripe dentro do fluxo da action. Falhas de
rede podiam perder a sincronização, deixar produto/preço divergente e acoplar a
latência da API externa à requisição administrativa.

## Decisão

- Toda mutação de produto (`create`, `update`, `delete` lógico) grava uma operação
  `SYNC` ou `ARCHIVE` na tabela `stripe_sync_outbox` na mesma transação Prisma da
  mutação. Operações `PENDING`/`FAILED` anteriores do mesmo produto são substituídas
  pela mais recente.
- O processamento ocorre fora da transação por `processStripeSyncOutbox` /
  `drainStripeSyncOutbox`, acionado de forma best-effort com `after()` nas actions,
  por retry manual no painel admin e pelo cron protegido
  `GET|POST /api/cron/stripe-sync` (header `Authorization: Bearer $CRON_SECRET`).
- Cada lote processa até 20 operações. Falhas incrementam `attempts`, gravam
  `lastError` (limitado a 500 caracteres) e aplicam backoff exponencial de 1 minuto
  até 1 hora; após 5 tentativas a operação fica `FAILED` e pode ser reenfileirada
  pelo admin ou pelo runbook.
- A operação `SYNC` cria/atualiza produto e preço no Stripe e persiste o
  `stripePriceId`; `ARCHIVE` arquiva o produto no Stripe.

## Consequências

- A API do Stripe não participa da transação do banco; a durabilidade da intenção
  de sincronização fica garantida pelo banco e reprocessável.
- O catálogo pode ficar temporariamente divergente até o drain/cron; monitores e
  o runbook usam a tabela `stripe_sync_outbox` e os logs `flow: "stripe-sync"`.
- O seed também usa o outbox para sincronizar os produtos ativos, portanto ainda
  requer `STRIPE_SECRET_KEY` válida e acesso à rede.
