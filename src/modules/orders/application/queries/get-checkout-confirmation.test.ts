import { describe, expect, it, vi } from 'vitest';

import {
  createFakeApplyOrderStatus,
  createFakeCheckoutSessionStatusGateway,
  createFakeOrderQueryRepository,
  makeOrderQueryRecord,
} from '../testing/query-fakes';

import { getCheckoutConfirmation } from './get-checkout-confirmation';

const NOW = new Date('2026-12-15T12:00:00.000Z');
const noopLogger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

function setup(
  overrides: Partial<Parameters<typeof makeOrderQueryRecord>[0]> = {},
  statuses: Record<string, 'PAID' | 'CANCELED' | null> = {},
) {
  const fake = createFakeOrderQueryRepository([
    makeOrderQueryRecord({
      id: 'order-1',
      userId: 'user-1',
      stripeSessionId: 'cs_1',
      status: 'PENDING',
      createdAt: new Date(NOW.getTime() - 60_000),
      ...overrides,
    }),
  ]);
  const gateway = createFakeCheckoutSessionStatusGateway({ statuses });
  const apply = createFakeApplyOrderStatus();

  return { fake, gateway, apply };
}

describe('getCheckoutConfirmation query', () => {
  it('returns null for blank, unknown or other user session ids without calling Stripe', async () => {
    const { fake, gateway, apply } = setup();

    const deps = {
      orderQueryRepository: fake.repository,
      sessionStatusGateway: gateway.gateway,
      applyOrderStatus: apply.applyOrderStatus,
      logger: noopLogger,
      now: () => NOW,
    };

    await expect(
      getCheckoutConfirmation(deps, { userId: 'user-1', stripeSessionId: '   ' }),
    ).resolves.toBeNull();
    await expect(
      getCheckoutConfirmation(deps, { userId: 'user-1', stripeSessionId: 'cs_missing' }),
    ).resolves.toBeNull();
    await expect(
      getCheckoutConfirmation(deps, { userId: 'user-2', stripeSessionId: 'cs_1' }),
    ).resolves.toBeNull();
    expect(gateway.calls).toEqual([]);
  });

  it('reconciles a recent pending order against Stripe and returns PAID', async () => {
    const { fake, gateway, apply } = setup({}, { cs_1: 'PAID' });

    const confirmation = await getCheckoutConfirmation(
      {
        orderQueryRepository: fake.repository,
        sessionStatusGateway: gateway.gateway,
        applyOrderStatus: apply.applyOrderStatus,
        logger: noopLogger,
        now: () => NOW,
      },
      { userId: 'user-1', stripeSessionId: 'cs_1' },
    );

    expect(gateway.calls).toEqual(['cs_1']);
    expect(apply.calls).toEqual([{ orderId: 'order-1', targetStatus: 'PAID' }]);
    expect(confirmation).toMatchObject({
      id: 'order-1',
      status: 'PAID',
      amount: { amount: 19990, currency: 'BRL' },
    });
  });

  it('returns the stored paid status without calling Stripe again', async () => {
    const { fake, gateway, apply } = setup({ status: 'PAID' });

    const confirmation = await getCheckoutConfirmation(
      {
        orderQueryRepository: fake.repository,
        sessionStatusGateway: gateway.gateway,
        applyOrderStatus: apply.applyOrderStatus,
        logger: noopLogger,
        now: () => NOW,
      },
      { userId: 'user-1', stripeSessionId: 'cs_1' },
    );

    expect(gateway.calls).toEqual([]);
    expect(confirmation?.status).toBe('PAID');
  });
});
