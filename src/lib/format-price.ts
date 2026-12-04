/**
 * Formats a value expressed in reais (not cents). Legacy helper used by the
 * order screens, which still read prices converted by `src/lib/orders.ts`.
 * Phase 2 should migrate those screens to `Money`/`formatMoney` and remove this.
 */
export const formatPrice = (value: number) =>
  value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
