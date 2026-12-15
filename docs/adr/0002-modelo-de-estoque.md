# ADR 0002 — Modelo de estoque

## Contexto

O estoque precisava refletir pagamentos confirmados sem permitir venda além do
disponível, mas o webhook pode chegar atrasado, duplicado ou fora de ordem, e o
pagamento já aprovado não pode ser rejeitado por falta de estoque.

## Decisão

- A validação de estoque ocorre no checkout apenas para bloquear itens inativos,
  inexistentes ou com quantidade maior que o estoque atual.
- O estoque **não é reservado** na criação do pedido `PENDING`; ele é decrementado
  somente quando o pedido transita para `PAID`.
- A confirmação de pagamento (webhook Stripe ou reconciliação) roda em uma única
  transação Prisma: claim do evento em `stripe_webhook_events`, transição de status
  com `updateMany` condicional ao status esperado e decremento de estoque.
- O decremento agrega itens do mesmo produto e usa `updateMany` com
  `where: { id, stock: { gte: quantity } }`. Se o produto foi removido ou o estoque
  não é suficiente, o decremento é ignorado, o pedido permanece `PAID` e o
  incidente é registrado em log (`stock could not be decremented...`) para
  acompanhamento pelo runbook.
- Transições inválidas são rejeitadas por `canTransition`; eventos duplicados são
  deduplicados pelo ledger de webhooks.

## Consequências

- Não há oversell silencioso em transições concorrentes: o decremento condicional
  evita estoque negativo e o `CHECK` do banco reforça `stock >= 0`.
- Checkouts pendentes concorrentes podem ultrapassar o estoque disponível; a loja
  honra o pagamento confirmado e sinaliza divergência para operação manual.
- Não existe reserva nem expiração automática de estoque; pedidos `PENDING`
  antigos são tratados por reconciliação e pelo runbook.
