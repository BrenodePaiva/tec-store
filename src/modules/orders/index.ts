import 'server-only';

import type Stripe from 'stripe';

import { requireAdmin } from '@/lib/auth-guard';
import { logger } from '@/lib/logger';
import { getUserReviewRatings } from '@/modules/reviews';

import { getAdminOrders as getAdminOrdersQuery } from './application/queries/get-admin-orders';
import { getCheckoutConfirmation as getCheckoutConfirmationQuery } from './application/queries/get-checkout-confirmation';
import { getUserOrders as getUserOrdersQuery } from './application/queries/get-user-orders';
import { applyOrderStatus as applyOrderStatusUseCase } from './application/use-cases/apply-order-status';
import { handleStripeEvent as handleStripeEventUseCase } from './application/use-cases/handle-stripe-event';
import { prismaOrderEventRepository } from './infrastructure/prisma/prisma-order-event-repository';
import { prismaOrderQueryRepository } from './infrastructure/prisma/prisma-order-query-repository';
import { stripeCheckoutSessionStatusGateway } from './infrastructure/stripe/stripe-checkout-session-status-gateway';
import { mapStripeEventToWebhookEvent } from './infrastructure/stripe/stripe-event-mapper';

export * from './domain';

const orderEventDeps = {
  orderEventRepository: prismaOrderEventRepository,
};

export const handleStripeEvent = (event: Stripe.Event) =>
  handleStripeEventUseCase(
    {
      orderEventRepository: prismaOrderEventRepository,
      logger: logger.with({ flow: 'webhook' }),
    },
    mapStripeEventToWebhookEvent(event),
  );

export const applyOrderStatus = (input: {
  orderId: string;
  targetStatus: Parameters<typeof applyOrderStatusUseCase>[1]['targetStatus'];
  paymentIntentId?: string;
}) => applyOrderStatusUseCase(orderEventDeps, input);

const orderQueryDeps = {
  orderQueryRepository: prismaOrderQueryRepository,
  reviewRatingReader: {
    getUserReviewRatings,
  },
  sessionStatusGateway: stripeCheckoutSessionStatusGateway,
  applyOrderStatus: (input: { orderId: string; targetStatus: 'PAID' | 'CANCELED' }) =>
    applyOrderStatus(input),
  logger: logger.with({ flow: 'reconcile' }),
};

export const getAdminOrders = async (params: Parameters<typeof getAdminOrdersQuery>[1] = {}) => {
  await requireAdmin();

  return getAdminOrdersQuery(orderQueryDeps, params);
};

export const getUserOrders = (userId: string) => getUserOrdersQuery(orderQueryDeps, userId);

export const getCheckoutConfirmation = (userId: string, stripeSessionId: string) =>
  getCheckoutConfirmationQuery(orderQueryDeps, { userId, stripeSessionId });

export {
  ADMIN_ORDERS_PAGE_SIZE,
  USER_ORDERS_LIMIT,
  parseAdminOrderFilters,
  parseAdminOrdersPage,
} from './application/queries/order-filters';
export type { GetAdminOrdersParams } from './application/queries/get-admin-orders';
export type { CheckoutConfirmation } from './application/queries/get-checkout-confirmation';
export type { HandleStripeEventResult } from './application/use-cases/handle-stripe-event';
