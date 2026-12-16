import { isDomainError, DomainError } from '@/shared/domain/errors';
import { silentLogger, type Logger } from '@/shared/ports/logger';

import { buildCheckoutSummary, validateCheckoutItems, type CheckoutItemInput } from '../../domain';
import type { CatalogProductReader } from '../ports/catalog-product-reader';
import type { CheckoutSessionGateway } from '../ports/checkout-session-gateway';
import type { StripeCustomerRepository } from '../ports/customer-repository';
import type { CheckoutOrder, CheckoutOrderRepository } from '../ports/order-repository';

const CHECKOUT_FAILED_MESSAGE =
  'Não foi possível iniciar o checkout. Tente novamente em instantes.';

export type CheckoutUrls = {
  successUrl: string;
  cancelUrl: string;
};

export type CreateCheckoutSessionDeps = {
  catalogProductReader: CatalogProductReader;
  customerRepository: StripeCustomerRepository;
  orderRepository: CheckoutOrderRepository;
  sessionGateway: CheckoutSessionGateway;
  checkoutUrls: CheckoutUrls;
  logger?: Logger;
  now?: () => Date;
};

export type CreateCheckoutSessionInput = {
  userId: string;
  userEmail: string;
  items: CheckoutItemInput[];
  idempotencyKey: string;
};

export type CreateCheckoutSessionResult = {
  url: string;
  sessionId: string;
};

function toExistingSession(order: CheckoutOrder, userId: string): CreateCheckoutSessionResult {
  if (order.userId !== userId) {
    throw new DomainError('CHECKOUT_SESSION_FAILED', CHECKOUT_FAILED_MESSAGE);
  }

  if (order.stripeSessionId && order.stripeSessionUrl) {
    return { sessionId: order.stripeSessionId, url: order.stripeSessionUrl };
  }

  throw new DomainError('CHECKOUT_SESSION_FAILED', CHECKOUT_FAILED_MESSAGE);
}

async function resolveCustomerId(
  deps: Pick<CreateCheckoutSessionDeps, 'customerRepository' | 'sessionGateway' | 'logger'>,
  input: { userId: string; email: string },
): Promise<string> {
  const logger = deps.logger ?? silentLogger;
  const existing = await deps.customerRepository.findByUserId(input.userId);

  if (existing) {
    return existing.stripeCustomerId;
  }

  const created = await deps.sessionGateway.createCustomer({
    userId: input.userId,
    email: input.email,
  });

  const saved = await deps.customerRepository.saveIfAbsent({
    userId: input.userId,
    stripeCustomerId: created.id,
  });

  if (saved.stripeCustomerId !== created.id) {
    logger.warn('[checkout] reused concurrent stripe customer', {
      userId: input.userId,
      stripeCustomerId: saved.stripeCustomerId,
    });
  }

  return saved.stripeCustomerId;
}

/**
 * Creates a Stripe Checkout session with authoritative server-side pricing,
 * stock validation, per-attempt idempotency and compensation when the gateway
 * fails after the pending order is persisted.
 */
export async function createCheckoutSession(
  deps: CreateCheckoutSessionDeps,
  input: CreateCheckoutSessionInput,
): Promise<CreateCheckoutSessionResult> {
  const logger = deps.logger ?? silentLogger;
  const idempotencyKey = input.idempotencyKey.trim();

  if (!idempotencyKey) {
    throw new DomainError('CHECKOUT_INVALID_ITEMS', 'Tentativa de checkout inválida.');
  }

  const items = validateCheckoutItems(input.items);

  const existingOrder = await deps.orderRepository.findByIdempotencyKey(idempotencyKey);

  if (existingOrder) {
    return toExistingSession(existingOrder, input.userId);
  }

  const products = await deps.catalogProductReader.findActiveByIds(
    items.map((item) => item.productId),
  );
  const summary = buildCheckoutSummary(items, products);

  let customerId: string;

  try {
    customerId = await resolveCustomerId(deps, {
      userId: input.userId,
      email: input.userEmail,
    });
  } catch (error) {
    logger.error('[checkout] failed to resolve stripe customer', {
      userId: input.userId,
      error,
    });

    throw new DomainError('CHECKOUT_SESSION_FAILED', CHECKOUT_FAILED_MESSAGE);
  }

  let order: CheckoutOrder;

  try {
    order = await deps.orderRepository.createPending({
      userId: input.userId,
      stripeCustomerId: customerId,
      idempotencyKey,
      amount: summary.total,
      lines: summary.lines,
    });
  } catch (error) {
    // Two concurrent clicks with the same idempotency key: the winner's order
    // is unique, so re-read and return its session when available.
    const racedOrder = await deps.orderRepository.findByIdempotencyKey(idempotencyKey);

    if (racedOrder) {
      return toExistingSession(racedOrder, input.userId);
    }

    logger.error('[checkout] failed to persist pending order', {
      userId: input.userId,
      error,
    });

    throw new DomainError('CHECKOUT_SESSION_FAILED', CHECKOUT_FAILED_MESSAGE);
  }

  try {
    const session = await deps.sessionGateway.createSession({
      orderId: order.id,
      userId: input.userId,
      customerId,
      lineItems: summary.lines,
      successUrl: deps.checkoutUrls.successUrl,
      cancelUrl: deps.checkoutUrls.cancelUrl,
    });

    if (!session.url) {
      throw new Error('Stripe session did not return a checkout URL');
    }

    await deps.orderRepository.attachSession({
      orderId: order.id,
      sessionId: session.id,
      sessionUrl: session.url,
    });

    logger.info('[checkout] session created', {
      orderId: order.id,
      userId: input.userId,
      sessionId: session.id,
      amount: summary.total.amount,
    });

    return { sessionId: session.id, url: session.url };
  } catch (error) {
    if (!isDomainError(error)) {
      logger.error('[checkout] stripe session creation failed', {
        orderId: order.id,
        userId: input.userId,
        error,
      });
    }

    try {
      await deps.orderRepository.markFailed(order.id, (deps.now ?? (() => new Date()))());
    } catch (compensationError) {
      logger.error('[checkout] failed to mark pending order as FAILED', {
        orderId: order.id,
        error: compensationError,
      });
    }

    if (isDomainError(error)) {
      throw error;
    }

    throw new DomainError('CHECKOUT_SESSION_FAILED', CHECKOUT_FAILED_MESSAGE);
  }
}
