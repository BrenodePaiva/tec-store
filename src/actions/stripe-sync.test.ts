import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DomainError } from '@/shared/domain/errors';

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  requestProductStripeSync: vi.fn(),
  requestAllActiveProductsStripeSync: vi.fn(),
  processStripeSyncOutbox: vi.fn(),
  drainStripeSyncOutbox: vi.fn(),
  retryStripeSyncOperationUseCase: vi.fn(),
}));

vi.mock('@/lib/auth-guard', () => ({
  requireAdmin: mocks.requireAdmin,
}));

vi.mock('@/modules/catalog', () => ({
  requestProductStripeSync: mocks.requestProductStripeSync,
  requestAllActiveProductsStripeSync: mocks.requestAllActiveProductsStripeSync,
  processStripeSyncOutbox: mocks.processStripeSyncOutbox,
  drainStripeSyncOutbox: mocks.drainStripeSyncOutbox,
  retryStripeSyncOperation: mocks.retryStripeSyncOperationUseCase,
}));

import {
  retryStripeSyncOperation as retryStripeSyncAction,
  syncAllProductsToStripe as syncAllProductsAction,
  syncProductToStripe as syncProductAction,
} from './stripe-sync';

const PRODUCT_ID = '0190f7c8-8a2e-7c3a-9d10-123456789abc';

const emptySummary = { processed: 0, succeeded: 0, failed: 0, items: [] };
const successSummary = {
  processed: 1,
  succeeded: 1,
  failed: 0,
  items: [{ id: 'outbox-1', productId: PRODUCT_ID, operation: 'SYNC', ok: true }],
};

describe('stripe-sync server actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not invoke Stripe when the caller is not an admin', async () => {
    mocks.requireAdmin.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(syncProductAction(PRODUCT_ID)).rejects.toThrow('NEXT_REDIRECT');
    await expect(syncAllProductsAction()).rejects.toThrow('NEXT_REDIRECT');

    expect(mocks.requestProductStripeSync).not.toHaveBeenCalled();
    expect(mocks.requestAllActiveProductsStripeSync).not.toHaveBeenCalled();
  });

  it('rejects an invalid product id without calling the module', async () => {
    mocks.requireAdmin.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });

    const result = await syncProductAction('not-a-uuid');

    expect(result).toEqual({
      success: false,
      message: 'Produto inválido. Atualize a página e tente novamente.',
    });
    expect(mocks.requestProductStripeSync).not.toHaveBeenCalled();
  });

  it('enqueues and processes a single product sync', async () => {
    mocks.requireAdmin.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });
    mocks.requestProductStripeSync.mockResolvedValue({ id: 'outbox-1' });
    mocks.processStripeSyncOutbox.mockResolvedValue(successSummary);

    await expect(syncProductAction(PRODUCT_ID)).resolves.toEqual({
      success: true,
      data: { summary: successSummary },
    });
    expect(mocks.requestProductStripeSync).toHaveBeenCalledWith(PRODUCT_ID);
    expect(mocks.processStripeSyncOutbox).toHaveBeenCalledWith({ productId: PRODUCT_ID });
  });

  it('returns a clear error when the product no longer exists', async () => {
    mocks.requireAdmin.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });
    mocks.requestProductStripeSync.mockRejectedValue(
      new DomainError('PRODUCT_NOT_FOUND', 'Produto não encontrado.'),
    );

    await expect(syncProductAction(PRODUCT_ID)).resolves.toEqual({
      success: false,
      message: 'Produto não encontrado.',
    });
  });

  it('keeps failed operations queued and informs the admin', async () => {
    mocks.requireAdmin.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });
    mocks.requestProductStripeSync.mockResolvedValue({ id: 'outbox-1' });
    mocks.processStripeSyncOutbox.mockResolvedValue({
      processed: 1,
      succeeded: 0,
      failed: 1,
      items: [{ id: 'outbox-1', productId: PRODUCT_ID, operation: 'SYNC', ok: false }],
    });

    await expect(syncProductAction(PRODUCT_ID)).resolves.toEqual({
      success: false,
      message:
        'Não foi possível sincronizar o produto com o Stripe. A operação ficou na fila e será repetida automaticamente.',
    });
  });

  it('enqueues active products and drains the outbox for a bulk sync', async () => {
    mocks.requireAdmin.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });
    mocks.requestAllActiveProductsStripeSync.mockResolvedValue([
      { id: 'outbox-1' },
      { id: 'outbox-2' },
    ]);
    mocks.drainStripeSyncOutbox.mockResolvedValue(emptySummary);

    await expect(syncAllProductsAction()).resolves.toEqual({
      success: true,
      data: { enqueued: 2, summary: emptySummary },
    });
  });

  it('retries an outbox operation for admins and reports the outcome', async () => {
    mocks.requireAdmin.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });
    mocks.retryStripeSyncOperationUseCase.mockResolvedValue({
      retried: true,
      entry: { id: PRODUCT_ID },
      summary: successSummary,
    });

    await expect(retryStripeSyncAction(PRODUCT_ID)).resolves.toEqual({
      success: true,
      message: 'Sincronização com o Stripe concluída.',
    });
    expect(mocks.retryStripeSyncOperationUseCase).toHaveBeenCalledWith(PRODUCT_ID);
  });

  it('rejects an invalid outbox id without retrying', async () => {
    mocks.requireAdmin.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });

    await expect(retryStripeSyncAction('invalid')).resolves.toEqual({
      success: false,
      message: 'Operação de sincronização inválida. Atualize a página e tente novamente.',
    });
    expect(mocks.retryStripeSyncOperationUseCase).not.toHaveBeenCalled();
  });
});
