import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  syncProductToStripe: vi.fn(),
  syncAllProductsToStripe: vi.fn(),
}));

vi.mock('@/lib/auth-guard', () => ({
  requireAdmin: mocks.requireAdmin,
}));

vi.mock('@/lib/stripe-sync', () => ({
  syncProductToStripe: mocks.syncProductToStripe,
  syncAllProductsToStripe: mocks.syncAllProductsToStripe,
}));

import {
  syncAllProductsToStripe as syncAllProductsAction,
  syncProductToStripe as syncProductAction,
} from './stripe-sync';

const PRODUCT_ID = '0190f7c8-8a2e-7c3a-9d10-123456789abc';

describe('stripe-sync server actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not invoke Stripe when the caller is not an admin', async () => {
    mocks.requireAdmin.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(syncProductAction(PRODUCT_ID)).rejects.toThrow('NEXT_REDIRECT');
    await expect(syncAllProductsAction()).rejects.toThrow('NEXT_REDIRECT');

    expect(mocks.syncProductToStripe).not.toHaveBeenCalled();
    expect(mocks.syncAllProductsToStripe).not.toHaveBeenCalled();
  });

  it('rejects an invalid product id without calling Stripe', async () => {
    mocks.requireAdmin.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });

    const result = await syncProductAction('not-a-uuid');

    expect(result).toEqual({
      success: false,
      message: 'Produto inválido. Atualize a página e tente novamente.',
    });
    expect(mocks.syncProductToStripe).not.toHaveBeenCalled();
  });

  it('returns the adapter result for a valid admin request', async () => {
    mocks.requireAdmin.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });
    mocks.syncProductToStripe.mockResolvedValue({ stripePriceId: 'price_1' });

    await expect(syncProductAction(PRODUCT_ID)).resolves.toEqual({
      success: true,
      data: { stripePriceId: 'price_1' },
    });
  });
});
