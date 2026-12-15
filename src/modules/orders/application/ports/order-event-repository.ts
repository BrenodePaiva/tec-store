import type { OrderStatus } from '@/modules/orders/domain';

export type OrderStockItem = {
  productId: string | null;
  quantity: number;
};

export type OrderSnapshot = {
  id: string;
  status: OrderStatus;
  items: OrderStockItem[];
};

export type UpdateOrderStatusInput = {
  orderId: string;
  expectedStatus: OrderStatus;
  nextStatus: OrderStatus;
  occurredAt: Date;
  paymentIntentId?: string;
};

export interface OrderEventTransaction {
  /** Claims the event id. Returns `false` when it was already processed. */
  claimEvent(input: { id: string; type: string }): Promise<boolean>;
  findOrderById(orderId: string): Promise<OrderSnapshot | null>;
  findOrderBySessionId(sessionId: string): Promise<OrderSnapshot | null>;
  findOrderByPaymentIntentId(paymentIntentId: string): Promise<OrderSnapshot | null>;
  updateOrderStatus(input: UpdateOrderStatusInput): Promise<boolean>;
  decrementStock(items: readonly OrderStockItem[]): Promise<{ skippedProductIds: string[] }>;
}

export interface OrderEventRepository {
  runInTransaction<T>(handler: (transaction: OrderEventTransaction) => Promise<T>): Promise<T>;
}
