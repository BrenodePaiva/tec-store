import type { OrderStatus } from '@/modules/orders/domain';
import type { Money } from '@/shared/domain/money';

import type { CheckoutLine } from '../../domain';

export type CheckoutOrder = {
  id: string;
  userId: string;
  status: OrderStatus;
  stripeSessionId: string | null;
  stripeSessionUrl: string | null;
  idempotencyKey: string | null;
};

export type CreatePendingCheckoutOrderInput = {
  userId: string;
  stripeCustomerId: string;
  idempotencyKey: string;
  amount: Money;
  lines: readonly CheckoutLine[];
};

export type AttachCheckoutSessionInput = {
  orderId: string;
  sessionId: string;
  sessionUrl: string;
};

export interface CheckoutOrderRepository {
  findByIdempotencyKey(idempotencyKey: string): Promise<CheckoutOrder | null>;
  createPending(input: CreatePendingCheckoutOrderInput): Promise<CheckoutOrder>;
  attachSession(input: AttachCheckoutSessionInput): Promise<void>;
  markFailed(orderId: string, failedAt: Date): Promise<void>;
}
