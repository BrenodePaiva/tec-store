# ADR 0001 — Checkout, idempotência e URLs de retorno

## Contexto

O checkout antigo aceitava preços do cliente, podia criar pedidos órfãos ou
duplicados em cliques repetidos, derivava URLs de retorno da requisição e mantinha
um formulário morto de Stripe Elements no cliente.

## Decisão

- A server action `createCheckoutSession` exige sessão, valida o payload com Zod
  (`productId` UUID, quantidades, itens únicos e limite de itens) e retorna códigos
  de erro estruturados (`CheckoutErrorCode`) com mensagens em pt-BR.
- O módulo `src/modules/checkout` recalcula preços e totais a partir do catálogo
  ativo no banco usando `Money`; o cliente envia apenas IDs e quantidades.
- Cada tentativa usa um `idempotencyKey` UUID único em `orders.idempotencyKey`.
  Tentativas concorrentes releem o pedido vencedor e devolvem a mesma sessão Stripe.
- O pedido é persistido como `PENDING` antes da chamada ao Stripe. Se a criação da
  sessão falhar, o pedido é marcado como `FAILED` (compensação) e a falha é logada.
- As URLs de retorno vêm de `APP_URL` (fallback `BETTER_AUTH_URL`), nunca da
  requisição. A URL de sucesso inclui `session_id={CHECKOUT_SESSION_ID}`, e a página
  de sucesso só limpa o carrinho depois de confirmar no servidor que a sessão
  pertence ao usuário e está paga.
- O formulário `CheckoutForm`, `stripe-client`, variável publishable e dependências
  `@stripe/*` do cliente foram removidos; o fluxo usa o redirect hospedado do Stripe.

## Consequências

- Preços e disponibilidade são autoritativos no servidor; tentativas repetidas são
  seguras e pedidos com falha de gateway não ficam `PENDING` indefinidamente.
- Páginas de sucesso exibem estados de pago, pendente, cancelado ou não confirmado
  e não apagam o carrinho em acesso arbitrário à URL.
- A action precisa de `APP_URL` (ou `BETTER_AUTH_URL`) válida em produção e o
  carrinho local continua sendo a única fonte de itens até a criação do pedido.
