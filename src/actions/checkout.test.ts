import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DomainError } from '@/shared/domain/errors';

const mocks = vi.hoisted(() => ({
  requireSession: vi.fn(),
  createCheckoutSessionUseCase: vi.fn(),
}));

vi.mock('@/lib/auth-guard', () => ({
  requireSession: mocks.requireSession,
}));

vi.mock('@/modules/checkout', () => ({
  MAX_CHECKOUT_ITEMS: 50,
  MAX_CHECKOUT_ITEM_QUANTITY: 99,
  createCheckoutSession: mocks.createCheckoutSessionUseCase,
}));

import { createCheckoutSession } from './checkout';

const VALID_INPUT = {
  items: [{ productId: '0190f7c8-8a2e-7c3a-9d10-123456789abc', quantity: 2 }],
  idempotencyKey: '0190f7c8-8a2e-7c3a-9d10-abcdef123456',
};

const ADMIN_SESSION = {
  user: { id: 'user-1', email: 'buyer@test.com' },
};

describe('createCheckoutSession server action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireSession.mockResolvedValue(ADMIN_SESSION);
  });

  it('returns an auth error without calling the use case when there is no session', async () => {
    mocks.requireSession.mockRejectedValue(new Error('Unauthorized'));

    await expect(createCheckoutSession(VALID_INPUT)).resolves.toEqual({
      error: 'Entre na sua conta para finalizar a compra.',
      code: 'UNAUTHENTICATED',
    });
    expect(mocks.createCheckoutSessionUseCase).not.toHaveBeenCalled();
  });

  it.each([
    ['empty items', { ...VALID_INPUT, items: [] }],
    ['non-uuid product', { ...VALID_INPUT, items: [{ productId: '1', quantity: 1 }] }],
    ['zero quantity', { ...VALID_INPUT, items: [{ ...VALID_INPUT.items[0], quantity: 0 }] }],
    [
      'quantity above limit',
      { ...VALID_INPUT, items: [{ ...VALID_INPUT.items[0], quantity: 100 }] },
    ],
    ['duplicate products', { ...VALID_INPUT, items: [VALID_INPUT.items[0], VALID_INPUT.items[0]] }],
    ['missing idempotency key', { items: VALID_INPUT.items }],
    ['invalid idempotency key', { ...VALID_INPUT, idempotencyKey: 'abc' }],
    ['non-object payload', null],
  ])('rejects invalid payload (%s) without calling the use case', async (_, payload) => {
    await expect(createCheckoutSession(payload)).resolves.toEqual({
      error: 'Não foi possível validar o carrinho. Atualize a página e tente novamente.',
      code: 'INVALID_CART',
    });
    expect(mocks.createCheckoutSessionUseCase).not.toHaveBeenCalled();
  });

  it('passes the authenticated user and validated items to the use case', async () => {
    mocks.createCheckoutSessionUseCase.mockResolvedValue({
      url: 'https://checkout.stripe.test/cs_1',
      sessionId: 'cs_1',
    });

    await expect(createCheckoutSession(VALID_INPUT)).resolves.toEqual({
      url: 'https://checkout.stripe.test/cs_1',
      sessionId: 'cs_1',
    });
    expect(mocks.createCheckoutSessionUseCase).toHaveBeenCalledWith({
      userId: 'user-1',
      userEmail: 'buyer@test.com',
      items: VALID_INPUT.items,
      idempotencyKey: VALID_INPUT.idempotencyKey,
    });
  });

  it('maps domain errors to pt-BR messages', async () => {
    mocks.createCheckoutSessionUseCase.mockRejectedValue(
      new DomainError('INSUFFICIENT_STOCK', 'Estoque insuficiente para "Teclado".'),
    );

    await expect(createCheckoutSession(VALID_INPUT)).resolves.toEqual({
      error: 'Estoque insuficiente para "Teclado".',
      code: 'INSUFFICIENT_STOCK',
    });
  });

  it.each([
    ['PRODUCT_UNAVAILABLE', 'PRODUCT_UNAVAILABLE'],
    ['CHECKOUT_EMPTY', 'EMPTY_CART'],
    ['CHECKOUT_INVALID_ITEMS', 'INVALID_CART'],
    ['CHECKOUT_SESSION_FAILED', 'CHECKOUT_FAILED'],
  ] as const)('maps domain error %s to code %s', async (domainCode, expectedCode) => {
    mocks.createCheckoutSessionUseCase.mockRejectedValue(
      new DomainError(domainCode, 'Mensagem específica.'),
    );

    await expect(createCheckoutSession(VALID_INPUT)).resolves.toEqual({
      error: 'Mensagem específica.',
      code: expectedCode,
    });
  });

  it('hides unexpected errors behind a generic message', async () => {
    mocks.createCheckoutSessionUseCase.mockRejectedValue(new Error('database down'));
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(createCheckoutSession(VALID_INPUT)).resolves.toEqual({
      error: 'Não foi possível iniciar o checkout. Tente novamente em instantes.',
      code: 'CHECKOUT_FAILED',
    });
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
