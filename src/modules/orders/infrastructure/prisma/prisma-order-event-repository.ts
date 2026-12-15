import 'server-only';

import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import type { OrderStatus } from '@/modules/orders/domain';

import type {
  OrderEventRepository,
  OrderEventTransaction,
  OrderStockItem,
  UpdateOrderStatusInput,
} from '../../application/ports/order-event-repository';

const orderSnapshotSelect = {
  id: true,
  status: true,
  orderItems: {
    select: {
      productId: true,
      quantity: true,
    },
  },
} satisfies Prisma.OrderSelect;

type OrderSnapshotRecord = Prisma.OrderGetPayload<{ select: typeof orderSnapshotSelect }>;

function toSnapshot(record: OrderSnapshotRecord) {
  return {
    id: record.id,
    status: record.status as OrderStatus,
    items: record.orderItems.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    })),
  };
}

function transitionData(input: UpdateOrderStatusInput): Prisma.OrderUpdateManyMutationInput {
  const data: Prisma.OrderUpdateManyMutationInput = {
    status: input.nextStatus,
  };

  if (input.nextStatus === 'PAID') data.paidAt = input.occurredAt;
  if (input.nextStatus === 'FAILED') data.failedAt = input.occurredAt;
  if (input.nextStatus === 'CANCELED') data.canceledAt = input.occurredAt;

  if (input.paymentIntentId) {
    data.stripePaymentIntentId = input.paymentIntentId;
  }

  return data;
}

function createTransaction(tx: Prisma.TransactionClient): OrderEventTransaction {
  return {
    async claimEvent({ id, type }) {
      const result = await tx.stripeWebhookEvent.createMany({
        data: [{ id, type }],
        skipDuplicates: true,
      });

      return result.count > 0;
    },

    async findOrderById(orderId) {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        select: orderSnapshotSelect,
      });

      return order ? toSnapshot(order) : null;
    },

    async findOrderBySessionId(sessionId) {
      const order = await tx.order.findUnique({
        where: { stripeSessionId: sessionId },
        select: orderSnapshotSelect,
      });

      return order ? toSnapshot(order) : null;
    },

    async findOrderByPaymentIntentId(paymentIntentId) {
      const order = await tx.order.findUnique({
        where: { stripePaymentIntentId: paymentIntentId },
        select: orderSnapshotSelect,
      });

      return order ? toSnapshot(order) : null;
    },

    async updateOrderStatus(input) {
      const result = await tx.order.updateMany({
        where: { id: input.orderId, status: input.expectedStatus },
        data: transitionData(input),
      });

      return result.count > 0;
    },

    async decrementStock(items) {
      const aggregated = new Map<string, number>();

      for (const item of items) {
        if (!item.productId) continue;
        aggregated.set(item.productId, (aggregated.get(item.productId) ?? 0) + item.quantity);
      }

      const skippedProductIds: string[] = [];

      for (const [productId, quantity] of aggregated) {
        // Paid orders are never blocked by stock exhaustion: when the product
        // was deleted or no longer has enough stock, the decrement is skipped
        // and reported to the logger for manual follow-up.
        const result = await tx.product.updateMany({
          where: { id: productId, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });

        if (result.count === 0) {
          skippedProductIds.push(productId);
        }
      }

      return { skippedProductIds };
    },
  };
}

export const prismaOrderEventRepository: OrderEventRepository = {
  async runInTransaction(handler) {
    return prisma.$transaction((tx) => handler(createTransaction(tx)));
  },
};
