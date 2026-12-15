import type { Money } from '@/shared/domain/money';
import { silentLogger, type Logger } from '@/shared/ports/logger';

import type { OrderStatus } from '../../domain';
import type { CheckoutSessionStatusGateway } from '../ports/checkout-session-status-gateway';
import type { OrderQueryRepository } from '../ports/order-query-repository';

import type { ApplyExternalStatus, ReconcileLimits } from './reconcile-pending-orders';
import { reconcilePendingOrders } from './reconcile-pending-orders';

export type GetCheckoutConfirmationDeps = {
  orderQueryRepository: OrderQueryRepository;
  sessionStatusGateway: CheckoutSessionStatusGateway;
  applyOrderStatus: ApplyExternalStatus;
  logger?: Logger;
  now?: () => Date;
  reconcileLimits?: ReconcileLimits;
};

export type CheckoutConfirmation = {
  id: string;
  status: OrderStatus;
  amount: Money;
  createdAt: Date;
};

/**
 * Confirms a checkout for the authenticated user and Stripe session. The
 * order must belong to `userId`; a pending order is reconciled against Stripe
 * so a missed webhook does not leave a paid purchase looking pending.
 */
export async function getCheckoutConfirmation(
  deps: GetCheckoutConfirmationDeps,
  input: { userId: string; stripeSessionId: string },
): Promise<CheckoutConfirmation | null> {
  const sessionId = input.stripeSessionId.trim();

  if (!sessionId) {
    return null;
  }

  const record = await deps.orderQueryRepository.findByStripeSessionId({
    userId: input.userId,
    stripeSessionId: sessionId,
  });

  if (!record) {
    return null;
  }

  const reconciledStatuses = await reconcilePendingOrders(
    {
      sessionStatusGateway: deps.sessionStatusGateway,
      applyOrderStatus: deps.applyOrderStatus,
      logger: deps.logger ?? silentLogger,
      ...(deps.now ? { now: deps.now } : {}),
      ...(deps.reconcileLimits ? { limits: deps.reconcileLimits } : {}),
    },
    [
      {
        id: record.id,
        status: record.status,
        stripeSessionId: record.stripeSessionId,
        createdAt: record.createdAt,
      },
    ],
  );

  return {
    id: record.id,
    status: reconciledStatuses.get(record.id) ?? record.status,
    amount: record.amount,
    createdAt: record.createdAt,
  };
}
