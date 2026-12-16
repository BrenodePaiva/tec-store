# ADR 0004 — Reconciliação e listagem de pedidos

## Contexto

O webhook Stripe é a fonte principal de atualização de pedidos, mas eventos podem
falhar ou atrasar. As páginas de pedidos precisavam refletir pagamentos recentes
sem fazer chamadas ilimitadas à API do Stripe nem carregar listas sem limite.

## Decisão

- O webhook `POST /api/stripe/webhook` é um adaptador fino: valida assinatura e
  delega para `handleStripeEvent`, que deduplica pelo ledger `stripe_webhook_events`
  e aplica transições de status e efeitos de estoque atomicamente.
- Queries de leitura de pedidos (`getUserOrders`, `getAdminOrders`) e a confirmação
  da página de sucesso chamam `reconcilePendingOrders` para pedidos `PENDING` com
  `stripeSessionId` criados nas últimas 24 horas.
- A reconciliação é limitada por chamada: no máximo 10 pedidos, concorrência de 5
  workers e timeout de 3 segundos por consulta ao Stripe. Falhas são logadas e não
  bloqueiam a listagem.
- Listagens são paginadas no banco: admin com paginação e filtros (`email`,
  `status`), usuário limitado aos 50 pedidos mais recentes. Pedidos do usuário são
  filtrados por `userId` também na consulta por sessão do checkout.
- A página de sucesso só renderiza o estado confirmado e só limpa o carrinho
  quando o pedido pertence ao usuário autenticado e está `PAID`.

## Consequências

- Webhooks perdidos recentes se recuperam na leitura sem penalizar a página com
  chamadas externas ilimitadas.
- Melhor latência e previsibilidade; pedidos `PENDING` fora da janela de 24h não
  são reconciliados automaticamente e exigem verificação operacional via runbook.
- A página de sucesso faz no máximo uma consulta de reconciliação ao Stripe para a
  sessão informada.
