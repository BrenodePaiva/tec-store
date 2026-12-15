# ADR 0006 — Convenção monetária

## Contexto

Preços em ponto flutuante (`Decimal`/`Float`) causam arredondamento inconsistente,
divergem entre banco, domínio e Stripe e dificultam validações. O projeto já usava
`Money` em centavos em parte do domínio, mas `Product.basePrice` ainda era decimal
em reais.

## Decisão

- A representação única no domínio é `Money = { amount: number; currency: 'BRL' }`
  com `amount` inteiro em centavos (unidades menores). Helpers ficam em
  `src/shared/domain/money.ts` (`money`, `addMoney`, `subtractMoney`,
  `multiplyMoney`, `parseBrlToCents`, `formatMoney`, `formatMoneyInput`).
- No banco, valores monetários são `Int` em centavos: `Product.basePrice`,
  `orders.amount`, `order_items.unitPrice` e `order_items.subtotal`. A migration
  `20261215124000_product_price_cents_and_constraints` converteu
  `Product.basePrice` com `ROUND(basePrice * 100)` e adicionou `CHECK` constraints
  de não negatividade e faixas (desconto 0–100, estoque >= 0, quantidade > 0,
  rating 1–5).
- Formulários usam `formatMoneyInput`/`parseBrlToCents` para entrada pt-BR;
  exibições usam `formatMoney`. A API do Stripe recebe `unit_amount` já em
  centavos.
- Números de ponto flutuante só aparecem em formatação/parsing de entrada, nunca
  em cálculos persistidos.

## Consequências

- Cálculos de checkout, pedidos, descontos e dashboard ficam determinísticos e
  alinhados ao Stripe.
- Bancos existentes são migrados pela migration (arredondamento para o centavo
  mais próximo); novos campos monetários devem seguir o mesmo padrão inteiro.
- Testes de integração opcionais (`TEST_DATABASE_URL`) validam as constraints.
