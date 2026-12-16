import type { OrderStatus } from '@/modules/orders/domain';
import { canTransition } from '@/modules/orders/domain';
import { silentLogger, type Logger } from '@/shared/ports/logger';

import type { OrderEventRepository } from '../ports/order-event-repository';

export type ApplyOrderStatusDeps = {
  orderEventRepository: OrderEventRepository;
  logger?: Logger;
  now?: () => Date;
};

export type ApplyOrderStatusInput = {
  orderId: string;
  targetStatus: OrderStatus;
  paymentIntentId?: string;
};

/**
 * Applies a status transition with the same guards and stock effects as the
 * webhook, without a ledger claim. Used by read-side reconciliation.
 */
export async function applyOrderStatus(
  { orderEventRepository, logger = silentLogger, now = () => new Date() }: ApplyOrderStatusDeps,
  input: ApplyOrderStatusInput,
): Promise<{ updated: boolean; status?: OrderStatus }> {
  const result = await orderEventRepository.runInTransaction(async (tx) => {
    const order = await tx.findOrderById(input.orderId);

    if (!order || !canTransition(order.status, input.targetStatus)) {
      return { updated: false, status: order?.status };
    }

    const updated = await tx.updateOrderStatus({
      orderId: order.id,
      expectedStatus: order.status,
      nextStatus: input.targetStatus,
      occurredAt: now(),
      ...(input.paymentIntentId ? { paymentIntentId: input.paymentIntentId } : {}),
    });

    if (!updated) {
      return { updated: false };
    }

    if (input.targetStatus === 'PAID') {
      const { skippedProductIds } = await tx.decrementStock(order.items);

      if (skippedProductIds.length > 0) {
        logger.warn('[orders] stock could not be decremented during reconciliation', {
          orderId: order.id,
          productIds: skippedProductIds,
        });
      }
    }

    return { updated: true, status: input.targetStatus };
  });

  return result;
}
