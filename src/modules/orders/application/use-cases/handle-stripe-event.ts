import type { OrderStatus, StripeWebhookEvent } from '@/modules/orders/domain';
import { canTransition, resolveWebhookAction } from '@/modules/orders/domain';
import { silentLogger, type Logger } from '@/shared/ports/logger';

import type {
  OrderEventRepository,
  OrderEventTransaction,
  OrderSnapshot,
} from '../ports/order-event-repository';

export type HandleStripeEventDeps = {
  orderEventRepository: OrderEventRepository;
  logger?: Logger;
  now?: () => Date;
};

export type HandleStripeEventResult = {
  outcome: 'processed' | 'duplicate' | 'ignored';
  orderId?: string;
  status?: OrderStatus;
  reason?: string;
};

async function findOrderForEvent(
  tx: OrderEventTransaction,
  event: StripeWebhookEvent,
): Promise<OrderSnapshot | null> {
  if (event.session) {
    if (event.session.orderId) {
      const order = await tx.findOrderById(event.session.orderId);
      if (order) return order;
    }

    if (event.session.paymentIntentId) {
      const order = await tx.findOrderByPaymentIntentId(event.session.paymentIntentId);
      if (order) return order;
    }

    return tx.findOrderBySessionId(event.session.sessionId);
  }

  if (event.paymentIntent) {
    if (event.paymentIntent.orderId) {
      const order = await tx.findOrderById(event.paymentIntent.orderId);
      if (order) return order;
    }

    return tx.findOrderByPaymentIntentId(event.paymentIntent.paymentIntentId);
  }

  return null;
}

/**
 * Processes a Stripe webhook event inside a single transaction: webhook ledger
 * claim, order status transition and (on payment confirmation) stock decrement
 * commit atomically. Any thrown error rolls everything back so Stripe's retry
 * can process the event again without duplicating effects.
 */
export async function handleStripeEvent(
  { orderEventRepository, logger = silentLogger, now = () => new Date() }: HandleStripeEventDeps,
  event: StripeWebhookEvent,
): Promise<HandleStripeEventResult> {
  const action = resolveWebhookAction(event);

  const result = await orderEventRepository.runInTransaction(async (tx) => {
    const claimed = await tx.claimEvent({ id: event.id, type: event.type });

    if (!claimed) {
      return { outcome: 'duplicate' as const };
    }

    if (action.kind === 'ignore') {
      return { outcome: 'ignored' as const, reason: action.reason };
    }

    const order = await findOrderForEvent(tx, event);

    if (!order) {
      return { outcome: 'ignored' as const, reason: 'order_not_found' };
    }

    if (!canTransition(order.status, action.target)) {
      return {
        outcome: 'ignored' as const,
        orderId: order.id,
        status: order.status,
        reason: `transition_not_allowed:${order.status}->${action.target}`,
      };
    }

    const occurredAt = now();
    const paymentIntentId = event.paymentIntent?.paymentIntentId ?? event.session?.paymentIntentId;

    const updated = await tx.updateOrderStatus({
      orderId: order.id,
      expectedStatus: order.status,
      nextStatus: action.target,
      occurredAt,
      ...(paymentIntentId ? { paymentIntentId } : {}),
    });

    if (!updated) {
      return {
        outcome: 'ignored' as const,
        orderId: order.id,
        reason: 'concurrent_transition',
      };
    }

    let skippedProductIds: string[] = [];

    if (action.target === 'PAID') {
      const stockResult = await tx.decrementStock(order.items);
      skippedProductIds = stockResult.skippedProductIds;
    }

    return {
      outcome: 'processed' as const,
      orderId: order.id,
      status: action.target,
      ...(skippedProductIds.length > 0 ? { skippedProductIds } : {}),
    };
  });

  if (result.outcome === 'processed' && 'skippedProductIds' in result) {
    logger.warn('[orders] stock could not be decremented for some items', {
      eventId: event.id,
      eventType: event.type,
      orderId: result.orderId,
      productIds: result.skippedProductIds,
    });
  }

  logger.info('[orders] stripe webhook processed', {
    eventId: event.id,
    eventType: event.type,
    outcome: result.outcome,
    ...(result.orderId ? { orderId: result.orderId } : {}),
    ...(result.status ? { status: result.status } : {}),
    ...(result.reason ? { reason: result.reason } : {}),
  });

  return result;
}
