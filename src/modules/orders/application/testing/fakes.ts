import type { OrderStatus } from '@/modules/orders/domain';

import type {
  OrderEventRepository,
  OrderEventTransaction,
  OrderSnapshot,
  OrderStockItem,
  UpdateOrderStatusInput,
} from '../ports/order-event-repository';

export type FakeOrder = {
  id: string;
  status: OrderStatus;
  stripeSessionId: string | null;
  stripePaymentIntentId: string | null;
  items: OrderStockItem[];
  paidAt?: Date;
  failedAt?: Date;
  canceledAt?: Date;
};

export function createInMemoryOrderEventRepository(
  seedOrders: FakeOrder[] = [],
  options: { stock?: Record<string, number>; failOnDecrement?: boolean } = {},
) {
  const orders = new Map(
    seedOrders.map((order) => [order.id, { ...order, items: [...order.items] }]),
  );
  const stock = new Map(Object.entries(options.stock ?? {}));
  const events = new Map<string, string>();

  const makeTransaction = (
    orderStore: Map<string, FakeOrder>,
    eventStore: Map<string, string>,
    stockStore: Map<string, number>,
  ): OrderEventTransaction => ({
    async claimEvent({ id, type }) {
      if (eventStore.has(id)) return false;
      eventStore.set(id, type);
      return true;
    },

    async findOrderById(orderId) {
      const order = orderStore.get(orderId);
      return order ? toSnapshot(order) : null;
    },

    async findOrderBySessionId(sessionId) {
      const order = [...orderStore.values()].find((item) => item.stripeSessionId === sessionId);
      return order ? toSnapshot(order) : null;
    },

    async findOrderByPaymentIntentId(paymentIntentId) {
      const order = [...orderStore.values()].find(
        (item) => item.stripePaymentIntentId === paymentIntentId,
      );
      return order ? toSnapshot(order) : null;
    },

    async updateOrderStatus(input: UpdateOrderStatusInput) {
      const order = orderStore.get(input.orderId);
      if (!order || order.status !== input.expectedStatus) return false;

      order.status = input.nextStatus;
      if (input.nextStatus === 'PAID') order.paidAt = input.occurredAt;
      if (input.nextStatus === 'FAILED') order.failedAt = input.occurredAt;
      if (input.nextStatus === 'CANCELED') order.canceledAt = input.occurredAt;
      if (input.paymentIntentId) order.stripePaymentIntentId = input.paymentIntentId;
      return true;
    },

    async decrementStock(items) {
      if (options.failOnDecrement) {
        throw new Error('stock decrement failed');
      }

      const skippedProductIds: string[] = [];
      const aggregated = new Map<string, number>();

      for (const item of items) {
        if (!item.productId) continue;
        aggregated.set(item.productId, (aggregated.get(item.productId) ?? 0) + item.quantity);
      }

      for (const [productId, quantity] of aggregated) {
        const current = stockStore.get(productId);

        if (current === undefined) {
          skippedProductIds.push(productId);
          continue;
        }

        if (current < quantity) {
          skippedProductIds.push(productId);
          continue;
        }

        stockStore.set(productId, current - quantity);
      }

      return { skippedProductIds };
    },
  });

  const repository: OrderEventRepository = {
    async runInTransaction(handler) {
      // Clone state so a thrown error rolls back every mutation.
      const orderClone = new Map(
        [...orders].map(([id, order]) => [
          id,
          { ...order, items: order.items.map((item) => ({ ...item })) },
        ]),
      );
      const eventClone = new Map(events);
      const stockClone = new Map(stock);

      const result = await handler(makeTransaction(orderClone, eventClone, stockClone));

      orders.clear();
      for (const [id, order] of orderClone) orders.set(id, order);
      events.clear();
      for (const [id, type] of eventClone) events.set(id, type);
      stock.clear();
      for (const [id, quantity] of stockClone) stock.set(id, quantity);

      return result;
    },
  };

  return { repository, orders, stock, events };
}

function toSnapshot(order: FakeOrder): OrderSnapshot {
  return {
    id: order.id,
    status: order.status,
    items: order.items.map((item) => ({ ...item })),
  };
}
