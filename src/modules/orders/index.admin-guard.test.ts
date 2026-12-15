import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  countAdminOrders: vi.fn(),
  findAdminOrders: vi.fn(),
}));

vi.mock('@/lib/auth-guard', () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock('@/modules/reviews', () => ({ getUserReviewRatings: vi.fn() }));
vi.mock('./infrastructure/prisma/prisma-order-event-repository', () => ({
  prismaOrderEventRepository: {},
}));
vi.mock('./infrastructure/prisma/prisma-order-query-repository', () => ({
  prismaOrderQueryRepository: {
    countAdminOrders: mocks.countAdminOrders,
    findAdminOrders: mocks.findAdminOrders,
  },
}));
vi.mock('./infrastructure/stripe/stripe-checkout-session-status-gateway', () => ({
  stripeCheckoutSessionStatusGateway: {},
}));
vi.mock('./infrastructure/stripe/stripe-event-mapper', () => ({
  mapStripeEventToWebhookEvent: vi.fn(),
}));

import { getAdminOrders } from './index';

describe('orders admin query authorization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockRejectedValue(new Error('NEXT_REDIRECT'));
  });

  it('does not query orders when the caller is not an admin', async () => {
    await expect(getAdminOrders()).rejects.toThrow('NEXT_REDIRECT');

    expect(mocks.requireAdmin).toHaveBeenCalled();
    expect(mocks.countAdminOrders).not.toHaveBeenCalled();
    expect(mocks.findAdminOrders).not.toHaveBeenCalled();
  });
});
