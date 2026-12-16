import { silentLogger, type Logger } from '@/shared/ports/logger';

import type { UserOrder } from '../../domain';
import type { CheckoutSessionStatusGateway } from '../ports/checkout-session-status-gateway';
import type {
  OrderQueryRecord,
  OrderQueryRepository,
  OrderReviewRatingReader,
} from '../ports/order-query-repository';

import { USER_ORDERS_LIMIT } from './order-filters';
import type { ApplyExternalStatus, ReconcileLimits } from './reconcile-pending-orders';
import { reconcilePendingOrders } from './reconcile-pending-orders';

export type GetUserOrdersDeps = {
  orderQueryRepository: OrderQueryRepository;
  reviewRatingReader: OrderReviewRatingReader;
  sessionStatusGateway: CheckoutSessionStatusGateway;
  applyOrderStatus: ApplyExternalStatus;
  logger?: Logger;
  now?: () => Date;
  reconcileLimits?: ReconcileLimits;
};

function collectProductIds(records: ReadonlyArray<OrderQueryRecord>): string[] {
  const ids = new Set<string>();

  for (const record of records) {
    for (const item of record.items) {
      if (item.productId) ids.add(item.productId);
    }
  }

  return [...ids];
}

/**
 * Loads the most recent orders for a customer (bounded to 50), reconciles only
 * recent pending orders and enriches items with the customer's review state.
 */
export async function getUserOrders(deps: GetUserOrdersDeps, userId: string): Promise<UserOrder[]> {
  const logger = deps.logger ?? silentLogger;
  const records = await deps.orderQueryRepository.findUserOrders({
    userId,
    take: USER_ORDERS_LIMIT,
  });

  const reconciledStatuses = await reconcilePendingOrders(
    {
      sessionStatusGateway: deps.sessionStatusGateway,
      applyOrderStatus: deps.applyOrderStatus,
      logger,
      ...(deps.now ? { now: deps.now } : {}),
      ...(deps.reconcileLimits ? { limits: deps.reconcileLimits } : {}),
    },
    records.map((record) => ({
      id: record.id,
      status: record.status,
      stripeSessionId: record.stripeSessionId,
      createdAt: record.createdAt,
    })),
  );

  const productIds = collectProductIds(records);
  const ratings = productIds.length
    ? await deps.reviewRatingReader.getUserReviewRatings(userId, productIds)
    : [];
  const ratingMap = new Map(ratings.map((review) => [review.productId, review.rating]));

  return records.map((record) => ({
    id: record.id,
    status: reconciledStatuses.get(record.id) ?? record.status,
    amount: record.amount,
    currency: record.currency,
    createdAt: record.createdAt,
    items: record.items.map((item) => {
      const reviewed = item.productId ? ratingMap.has(item.productId) : false;

      return {
        ...item,
        reviewed,
        reviewRating: item.productId ? (ratingMap.get(item.productId) ?? null) : null,
      };
    }),
  }));
}
