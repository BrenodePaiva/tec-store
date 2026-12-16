import { describe, expect, it, vi } from 'vitest';

import {
  createFakeApplyOrderStatus,
  createFakeCheckoutSessionStatusGateway,
} from '../testing/query-fakes';

import { reconcilePendingOrders, type ReconcileOrderCandidate } from './reconcile-pending-orders';

const NOW = new Date('2026-12-15T12:00:00.000Z');
const recentDate = (minutesAgo = 5) => new Date(NOW.getTime() - minutesAgo * 60 * 1000);
const oldDate = new Date(NOW.getTime() - 25 * 60 * 60 * 1000);

function makeCandidate(overrides: Partial<ReconcileOrderCandidate> = {}): ReconcileOrderCandidate {
  return {
    id: 'order-1',
    status: 'PENDING',
    stripeSessionId: 'cs_1',
    createdAt: recentDate(),
    ...overrides,
  };
}

const noopLogger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

describe('reconcilePendingOrders', () => {
  it('only checks recent pending orders with a session and caps calls at 10', async () => {
    const orders: ReconcileOrderCandidate[] = [
      ...Array.from({ length: 15 }, (_, index) =>
        makeCandidate({
          id: `order-${index}`,
          stripeSessionId: `cs_${index}`,
          createdAt: recentDate(index + 1),
        }),
      ),
      makeCandidate({ id: 'old', stripeSessionId: 'cs_old', createdAt: oldDate }),
      makeCandidate({ id: 'paid', status: 'PAID', stripeSessionId: 'cs_paid' }),
      makeCandidate({ id: 'no-session', stripeSessionId: null }),
    ];

    const gateway = createFakeCheckoutSessionStatusGateway({
      statuses: Object.fromEntries(
        orders.map((order) => [order.stripeSessionId ?? '', 'PAID' as const]),
      ),
    });
    const apply = createFakeApplyOrderStatus();

    const statuses = await reconcilePendingOrders(
      {
        sessionStatusGateway: gateway.gateway,
        applyOrderStatus: apply.applyOrderStatus,
        logger: noopLogger,
        now: () => NOW,
      },
      orders,
    );

    expect(gateway.calls).toHaveLength(10);
    expect(apply.calls).toHaveLength(10);
    expect(gateway.calls).not.toContain('cs_old');
    expect(gateway.calls).not.toContain('cs_paid');
    expect(gateway.calls).not.toContain(undefined);
    expect(statuses.size).toBe(10);
  });

  it('limits external calls in flight to 5 concurrent workers', async () => {
    const orders = Array.from({ length: 10 }, (_, index) =>
      makeCandidate({
        id: `order-${index}`,
        stripeSessionId: `cs_${index}`,
        createdAt: recentDate(index + 1),
      }),
    );
    const gateway = createFakeCheckoutSessionStatusGateway({
      async lookup() {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return 'PAID';
      },
    });
    const apply = createFakeApplyOrderStatus();

    await reconcilePendingOrders(
      {
        sessionStatusGateway: gateway.gateway,
        applyOrderStatus: apply.applyOrderStatus,
        logger: noopLogger,
        now: () => NOW,
      },
      orders,
    );

    expect(gateway.calls).toHaveLength(10);
    expect(gateway.metrics.maxActive).toBeLessThanOrEqual(5);
    expect(gateway.metrics.maxActive).toBeGreaterThan(1);
  });

  it('times out a slow Stripe call, logs it and still resolves the read', async () => {
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const gateway = createFakeCheckoutSessionStatusGateway({
      lookup: () => new Promise(() => {}),
    });
    const apply = createFakeApplyOrderStatus();

    const statuses = await reconcilePendingOrders(
      {
        sessionStatusGateway: gateway.gateway,
        applyOrderStatus: apply.applyOrderStatus,
        logger,
        now: () => NOW,
        limits: { timeoutMs: 10 },
      },
      [makeCandidate()],
    );

    expect(statuses.size).toBe(0);
    expect(apply.calls).toHaveLength(0);
    expect(logger.warn).toHaveBeenCalledWith(
      '[orders] failed to reconcile pending order',
      expect.objectContaining({ orderId: 'order-1' }),
    );
  });

  it('continues with other orders when one gateway lookup throws', async () => {
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const gateway = createFakeCheckoutSessionStatusGateway({
      async lookup(sessionId) {
        if (sessionId === 'cs_fail') throw new Error('network error');
        return 'CANCELED';
      },
    });
    const apply = createFakeApplyOrderStatus();

    const statuses = await reconcilePendingOrders(
      {
        sessionStatusGateway: gateway.gateway,
        applyOrderStatus: apply.applyOrderStatus,
        logger,
        now: () => NOW,
      },
      [
        makeCandidate({ id: 'fail', stripeSessionId: 'cs_fail', createdAt: recentDate(1) }),
        makeCandidate({ id: 'ok', stripeSessionId: 'cs_ok', createdAt: recentDate(2) }),
      ],
    );

    expect(statuses.get('ok')).toBe('CANCELED');
    expect(statuses.has('fail')).toBe(false);
    expect(logger.warn).toHaveBeenCalledTimes(1);
  });

  it('reflects the current status when the guarded transition returns updated=false', async () => {
    const gateway = createFakeCheckoutSessionStatusGateway({ statuses: { cs_1: 'PAID' } });
    const apply = createFakeApplyOrderStatus({
      result: () => ({ updated: false, status: 'CANCELED' }),
    });

    const statuses = await reconcilePendingOrders(
      {
        sessionStatusGateway: gateway.gateway,
        applyOrderStatus: apply.applyOrderStatus,
        logger: noopLogger,
        now: () => NOW,
      },
      [makeCandidate()],
    );

    expect(statuses.get('order-1')).toBe('CANCELED');
  });
});
