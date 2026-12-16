import { describe, expect, it, vi } from 'vitest';

import type { StripeWebhookEvent } from '@/modules/orders/domain';

import { createInMemoryOrderEventRepository, type FakeOrder } from '../testing/fakes';

import { handleStripeEvent } from './handle-stripe-event';

const NOW = new Date('2026-12-15T12:00:00.000Z');

function makeOrder(overrides: Partial<FakeOrder> = {}): FakeOrder {
  return {
    id: 'order-1',
    status: 'PENDING',
    stripeSessionId: 'cs_1',
    stripePaymentIntentId: null,
    items: [{ productId: 'product-1', quantity: 2 }],
    ...overrides,
  };
}

const sessionEvent = (
  type: string,
  overrides: Partial<NonNullable<StripeWebhookEvent['session']>> = {},
): StripeWebhookEvent => ({
  id: 'evt_1',
  type,
  session: {
    sessionId: 'cs_1',
    orderId: 'order-1',
    paymentStatus: 'paid',
    status: 'complete',
    ...overrides,
  },
});

const setup = (
  orders: FakeOrder[] = [makeOrder()],
  options: { stock?: Record<string, number>; failOnDecrement?: boolean } = {},
) => {
  const memory = createInMemoryOrderEventRepository(orders, {
    stock: options.stock ?? { 'product-1': 10 },
    failOnDecrement: options.failOnDecrement,
  });
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

  return {
    ...memory,
    logger,
    deps: { orderEventRepository: memory.repository, logger, now: () => NOW },
  };
};

describe('handleStripeEvent', () => {
  it('marks a paid checkout session as PAID and decrements stock once', async () => {
    const { deps, orders, stock } = setup();

    const result = await handleStripeEvent(deps, sessionEvent('checkout.session.completed'));

    expect(result).toMatchObject({ outcome: 'processed', orderId: 'order-1', status: 'PAID' });
    expect(orders.get('order-1')).toMatchObject({ status: 'PAID', paidAt: NOW });
    expect(stock.get('product-1')).toBe(8);
  });

  it('ignores an unpaid checkout session completion (Pix awaiting payment)', async () => {
    const { deps, orders } = setup();

    const result = await handleStripeEvent(
      deps,
      sessionEvent('checkout.session.completed', { paymentStatus: 'unpaid' }),
    );

    expect(result).toMatchObject({ outcome: 'ignored', reason: 'session_not_paid' });
    expect(orders.get('order-1')?.status).toBe('PENDING');
  });

  it('confirms async payments and fails async payment failures', async () => {
    const paid = setup();
    await expect(
      handleStripeEvent(paid.deps, sessionEvent('checkout.session.async_payment_succeeded')),
    ).resolves.toMatchObject({ outcome: 'processed', status: 'PAID' });

    const failed = setup();
    await expect(
      handleStripeEvent(failed.deps, sessionEvent('checkout.session.async_payment_failed')),
    ).resolves.toMatchObject({ outcome: 'processed', status: 'FAILED' });
    expect(failed.orders.get('order-1')).toMatchObject({ status: 'FAILED', failedAt: NOW });
  });

  it('cancels only pending orders when a checkout session expires', async () => {
    const pending = setup();
    await expect(
      handleStripeEvent(pending.deps, sessionEvent('checkout.session.expired')),
    ).resolves.toMatchObject({ outcome: 'processed', status: 'CANCELED' });
    expect(pending.orders.get('order-1')?.canceledAt).toEqual(NOW);

    const paid = setup([makeOrder({ status: 'PAID' })]);
    await expect(
      handleStripeEvent(paid.deps, sessionEvent('checkout.session.expired')),
    ).resolves.toMatchObject({ outcome: 'ignored' });
    expect(paid.orders.get('order-1')?.status).toBe('PAID');
  });

  it('does not regress a PAID order to FAILED or CANCELED', async () => {
    const { deps, orders } = setup([makeOrder({ status: 'PAID' })]);

    await expect(
      handleStripeEvent(deps, sessionEvent('checkout.session.async_payment_failed')),
    ).resolves.toMatchObject({ outcome: 'ignored' });

    expect(orders.get('order-1')?.status).toBe('PAID');
  });

  it('is idempotent for duplicated event ids and never decrements stock twice', async () => {
    const { deps, stock } = setup();

    const first = await handleStripeEvent(deps, sessionEvent('checkout.session.completed'));
    const second = await handleStripeEvent(deps, sessionEvent('checkout.session.completed'));

    expect(first.outcome).toBe('processed');
    expect(second.outcome).toBe('duplicate');
    expect(stock.get('product-1')).toBe(8);
  });

  it('handles payment_intent events with metadata and legacy fallback', async () => {
    const withMetadata = setup([makeOrder({ stripePaymentIntentId: 'pi_1' })]);
    await expect(
      handleStripeEvent(withMetadata.deps, {
        id: 'evt_pi_1',
        type: 'payment_intent.succeeded',
        paymentIntent: { paymentIntentId: 'pi_1', orderId: 'order-1' },
      }),
    ).resolves.toMatchObject({ outcome: 'processed', status: 'PAID' });

    const legacy = setup([makeOrder({ stripePaymentIntentId: 'pi_legacy' })]);
    await expect(
      handleStripeEvent(legacy.deps, {
        id: 'evt_pi_2',
        type: 'payment_intent.payment_failed',
        paymentIntent: { paymentIntentId: 'pi_legacy' },
      }),
    ).resolves.toMatchObject({ outcome: 'processed', status: 'FAILED' });
  });

  it('ignores events without an order reference', async () => {
    const { deps, logger } = setup();

    const result = await handleStripeEvent(deps, {
      id: 'evt_orphan',
      type: 'checkout.session.completed',
      session: {
        sessionId: 'cs_unknown',
        paymentStatus: 'paid',
        status: 'complete',
      },
    });

    expect(result).toMatchObject({ outcome: 'ignored', reason: 'order_not_found' });
    expect(logger.info).toHaveBeenCalled();
  });

  it('ignores unsupported event types but records them in the ledger', async () => {
    const { deps, events } = setup();

    const result = await handleStripeEvent(deps, { id: 'evt_unknown', type: 'customer.created' });

    expect(result).toMatchObject({ outcome: 'ignored', reason: 'unsupported_event' });
    expect(events.has('evt_unknown')).toBe(true);
  });

  it('rolls back the ledger claim and status when stock processing throws', async () => {
    const { deps, orders, events, stock } = setup([makeOrder()], {
      failOnDecrement: true,
    });

    await expect(
      handleStripeEvent(deps, sessionEvent('checkout.session.completed')),
    ).rejects.toThrow('stock decrement failed');

    expect(orders.get('order-1')?.status).toBe('PENDING');
    expect(events.has('evt_1')).toBe(false);
    expect(stock.get('product-1')).toBe(10);
  });

  it('logs a warning when stock cannot be decremented without blocking payment', async () => {
    const { deps, orders, logger } = setup([makeOrder()], { stock: { 'product-1': 1 } });

    const result = await handleStripeEvent(deps, sessionEvent('checkout.session.completed'));

    expect(result).toMatchObject({ outcome: 'processed', status: 'PAID' });
    expect(orders.get('order-1')?.status).toBe('PAID');
    expect(logger.warn).toHaveBeenCalled();
  });
});
