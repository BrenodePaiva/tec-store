export const ORDER_STATUSES = ['PENDING', 'PAID', 'FAILED', 'CANCELED', 'REFUNDED'] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const statusLabels: Record<OrderStatus, string> = {
  PENDING: 'Pendente',
  PAID: 'Pago',
  FAILED: 'Falhou',
  CANCELED: 'Cancelado',
  REFUNDED: 'Reembolsado',
};

export const statusVariant: Record<
  OrderStatus,
  'default' | 'secondary' | 'destructive' | 'outline'
> = {
  PENDING: 'secondary',
  PAID: 'default',
  FAILED: 'destructive',
  CANCELED: 'outline',
  REFUNDED: 'outline',
};

/**
 * Allowed order lifecycle transitions. `PAID` is terminal except for a future
 * refund. `FAILED -> PAID` is accepted because Stripe Checkout can retry a
 * declined card inside the same session; the reverse (`PAID -> FAILED`) is
 * never allowed.
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ['PAID', 'FAILED', 'CANCELED'],
  FAILED: ['PAID'],
  CANCELED: [],
  PAID: ['REFUNDED'],
  REFUNDED: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export function parseOrderStatus(value: string | null | undefined): OrderStatus | undefined {
  const normalized = value?.trim().toUpperCase();

  return normalized && isOrderStatus(normalized) ? normalized : undefined;
}
