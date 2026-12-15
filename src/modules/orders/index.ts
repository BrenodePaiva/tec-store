import 'server-only';

import type Stripe from 'stripe';

import { applyOrderStatus as applyOrderStatusUseCase } from './application/use-cases/apply-order-status';
import { handleStripeEvent as handleStripeEventUseCase } from './application/use-cases/handle-stripe-event';
import { prismaOrderEventRepository } from './infrastructure/prisma/prisma-order-event-repository';
import { mapStripeEventToWebhookEvent } from './infrastructure/stripe/stripe-event-mapper';

export * from './domain';

export const handleStripeEvent = (event: Stripe.Event) =>
  handleStripeEventUseCase(
    { orderEventRepository: prismaOrderEventRepository },
    mapStripeEventToWebhookEvent(event),
  );

export const applyOrderStatus = (input: {
  orderId: string;
  targetStatus: Parameters<typeof applyOrderStatusUseCase>[1]['targetStatus'];
  paymentIntentId?: string;
}) => applyOrderStatusUseCase({ orderEventRepository: prismaOrderEventRepository }, input);

export type { HandleStripeEventResult } from './application/use-cases/handle-stripe-event';
