import 'server-only';

import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import type { OrderStatus } from '@/modules/orders/domain';

import type {
  CheckoutOrder,
  CheckoutOrderRepository,
} from '../../application/ports/order-repository';

const checkoutOrderSelect = {
  id: true,
  userId: true,
  status: true,
  stripeSessionId: true,
  stripeSessionUrl: true,
  idempotencyKey: true,
} satisfies Prisma.OrderSelect;

type CheckoutOrderRecord = Prisma.OrderGetPayload<{ select: typeof checkoutOrderSelect }>;

function toCheckoutOrder(record: CheckoutOrderRecord): CheckoutOrder {
  return {
    id: record.id,
    userId: record.userId,
    status: record.status as OrderStatus,
    stripeSessionId: record.stripeSessionId,
    stripeSessionUrl: record.stripeSessionUrl,
    idempotencyKey: record.idempotencyKey,
  };
}

export const prismaCheckoutOrderRepository: CheckoutOrderRepository = {
  async findByIdempotencyKey(idempotencyKey) {
    const order = await prisma.order.findUnique({
      where: { idempotencyKey },
      select: checkoutOrderSelect,
    });

    return order ? toCheckoutOrder(order) : null;
  },

  async createPending(input) {
    const order = await prisma.order.create({
      data: {
        userId: input.userId,
        stripeCustomerId: input.stripeCustomerId,
        idempotencyKey: input.idempotencyKey,
        amount: input.amount.amount,
        currency: input.amount.currency.toLowerCase(),
        status: 'PENDING',
        orderItems: {
          create: input.lines.map((line) => ({
            productId: line.productId,
            productName: line.productName,
            productSlug: line.productSlug,
            productImageUrl: line.productImageUrl,
            quantity: line.quantity,
            unitPrice: line.unitPrice.amount,
            discountPercentage: line.discountPercentage,
            subtotal: line.subtotal.amount,
          })),
        },
      },
      select: checkoutOrderSelect,
    });

    return toCheckoutOrder(order);
  },

  async attachSession({ orderId, sessionId, sessionUrl }) {
    await prisma.order.update({
      where: { id: orderId },
      data: {
        stripeSessionId: sessionId,
        stripeSessionUrl: sessionUrl,
      },
    });
  },

  async markFailed(orderId, failedAt) {
    await prisma.order.updateMany({
      where: { id: orderId, status: 'PENDING' },
      data: { status: 'FAILED', failedAt },
    });
  },
};
