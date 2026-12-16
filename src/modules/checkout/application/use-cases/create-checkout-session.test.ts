import { describe, expect, it, vi } from 'vitest';

import { DomainError, isDomainError } from '@/shared/domain/errors';

import {
  createFakeCatalogProductReader,
  createFakeCheckoutSessionGateway,
  createInMemoryCheckoutOrderRepository,
  createInMemoryCustomerRepository,
  makeCheckoutProduct,
} from '../testing/fakes';

import {
  createCheckoutSession,
  type CheckoutUrls,
  type CreateCheckoutSessionDeps,
} from './create-checkout-session';

const NOW = new Date('2026-12-15T12:00:00.000Z');
const CHECKOUT_URLS: CheckoutUrls = {
  successUrl: 'https://store.test/checkout/success',
  cancelUrl: 'https://store.test/checkout/cancel',
};
const IDEMPOTENCY_KEY = '0190f7c8-8a2e-7c3a-9d10-123456789abc';

const input = {
  userId: 'user-1',
  userEmail: 'buyer@test.com',
  items: [{ productId: 'product-1', quantity: 2 }],
  idempotencyKey: IDEMPOTENCY_KEY,
};

function setup(
  options: {
    products?: ReturnType<typeof makeCheckoutProduct>[];
    customers?: Array<{ userId: string; stripeCustomerId: string }>;
    sessionGateway?: Parameters<typeof createFakeCheckoutSessionGateway>[0];
  } = {},
) {
  const catalog = createFakeCatalogProductReader(options.products ?? [makeCheckoutProduct()]);
  const customerRepository = createInMemoryCustomerRepository(options.customers ?? []);
  const orderRepository = createInMemoryCheckoutOrderRepository();
  const sessionGateway = createFakeCheckoutSessionGateway(options.sessionGateway);
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

  const deps: CreateCheckoutSessionDeps = {
    catalogProductReader: catalog,
    customerRepository,
    orderRepository,
    sessionGateway,
    checkoutUrls: CHECKOUT_URLS,
    logger,
    now: () => NOW,
  };

  return {
    deps,
    catalog,
    customerRepository,
    orderRepository,
    sessionGateway,
    logger,
  };
}

describe('createCheckoutSession use case', () => {
  it('prices the cart from the catalog and redirects to Stripe Checkout', async () => {
    const { deps, orderRepository, sessionGateway, customerRepository } = setup();

    const result = await createCheckoutSession(deps, input);

    expect(result).toEqual({
      sessionId: 'cs_2',
      url: 'https://checkout.stripe.test/cs_2',
    });

    const order = [...orderRepository.orders.values()][0];
    expect(order).toMatchObject({
      userId: 'user-1',
      stripeCustomerId: 'cus_1',
      status: 'PENDING',
      amount: 39980,
      idempotencyKey: IDEMPOTENCY_KEY,
      stripeSessionId: 'cs_2',
      stripeSessionUrl: 'https://checkout.stripe.test/cs_2',
    });
    expect(order?.lines[0]).toMatchObject({
      productId: 'product-1',
      quantity: 2,
      unitPrice: { amount: 19990, currency: 'BRL' },
      subtotal: { amount: 39980, currency: 'BRL' },
    });
    expect(customerRepository.customers.get('user-1')?.stripeCustomerId).toBe('cus_1');
    expect(sessionGateway.calls.createSession[0]).toMatchObject({
      orderId: order?.id,
      customerId: 'cus_1',
      successUrl: CHECKOUT_URLS.successUrl,
      cancelUrl: CHECKOUT_URLS.cancelUrl,
    });
  });

  it('rejects inactive, missing or out-of-stock products before touching Stripe', async () => {
    const inactive = setup({
      products: [makeCheckoutProduct({ isActive: false })],
    });

    await expect(createCheckoutSession(inactive.deps, input)).rejects.toThrowError(
      /não está mais disponível/i,
    );
    expect(inactive.sessionGateway.calls.createCustomer).toHaveLength(0);
    expect(inactive.orderRepository.orders.size).toBe(0);

    const insufficient = setup({
      products: [makeCheckoutProduct({ stock: 1 })],
    });

    await expect(createCheckoutSession(insufficient.deps, input)).rejects.toThrowError(
      /Estoque insuficiente/i,
    );
    expect(insufficient.orderRepository.orders.size).toBe(0);
  });

  it('marks the pending order as FAILED when Stripe session creation fails', async () => {
    const { deps, orderRepository, logger } = setup({
      sessionGateway: {
        async createSession() {
          throw new Error('stripe unavailable');
        },
      },
    });

    await expect(createCheckoutSession(deps, input)).rejects.toMatchObject({
      code: 'CHECKOUT_SESSION_FAILED',
    });

    const order = [...orderRepository.orders.values()][0];
    expect(order).toMatchObject({ status: 'FAILED', failedAt: NOW });
    expect(order?.stripeSessionId).toBeNull();
    expect(logger.error).toHaveBeenCalled();
  });

  it('marks the order as FAILED when Stripe does not return a URL', async () => {
    const { deps, orderRepository } = setup({
      sessionGateway: {
        async createSession() {
          return { id: 'cs_without_url', url: null };
        },
      },
    });

    await expect(createCheckoutSession(deps, input)).rejects.toMatchObject({
      code: 'CHECKOUT_SESSION_FAILED',
    });
    expect([...orderRepository.orders.values()][0]?.status).toBe('FAILED');
  });

  it('returns the existing session when retried with the same idempotency key', async () => {
    const { deps, orderRepository, sessionGateway, customerRepository } = setup();

    const first = await createCheckoutSession(deps, input);
    const second = await createCheckoutSession(deps, input);

    expect(second).toEqual(first);
    expect(orderRepository.orders.size).toBe(1);
    expect(sessionGateway.calls.createSession).toHaveLength(1);
    expect(customerRepository.customers.size).toBe(1);
  });

  it('does not leak an existing session from another user sharing a key', async () => {
    const { deps, orderRepository, sessionGateway } = setup();
    await createCheckoutSession(deps, input);

    await expect(createCheckoutSession(deps, { ...input, userId: 'user-2' })).rejects.toMatchObject(
      { code: 'CHECKOUT_SESSION_FAILED' },
    );
    expect(orderRepository.orders.size).toBe(1);
    expect(sessionGateway.calls.createSession).toHaveLength(1);
  });

  it('rejects a retry whose order has no Stripe session', async () => {
    const { deps, catalog, sessionGateway } = setup({
      sessionGateway: {
        async createSession() {
          throw new Error('stripe down');
        },
      },
    });

    await expect(createCheckoutSession(deps, input)).rejects.toMatchObject({
      code: 'CHECKOUT_SESSION_FAILED',
    });

    await expect(createCheckoutSession(deps, input)).rejects.toMatchObject({
      code: 'CHECKOUT_SESSION_FAILED',
    });
    expect(catalog.products.size).toBe(1);
    expect(sessionGateway.calls.createSession).toHaveLength(1);
  });

  it('reuses an existing Stripe customer without creating another', async () => {
    const { deps, sessionGateway } = setup({
      customers: [{ userId: 'user-1', stripeCustomerId: 'cus_existing' }],
    });

    const result = await createCheckoutSession(deps, input);

    expect(sessionGateway.calls.createCustomer).toHaveLength(0);
    expect(sessionGateway.calls.createSession[0]?.customerId).toBe('cus_existing');
    expect(result.url).toContain('checkout.stripe.test');
  });

  it('uses the winner customer when a concurrent request beats the save', async () => {
    const { deps, customerRepository, sessionGateway, logger } = setup();

    customerRepository.beforeNextSave(() => {
      customerRepository.customers.set('user-1', {
        userId: 'user-1',
        stripeCustomerId: 'cus_winner',
      });
    });

    await createCheckoutSession(deps, input);

    expect(sessionGateway.calls.createSession[0]?.customerId).toBe('cus_winner');
    expect(logger.warn).toHaveBeenCalledWith(
      '[checkout] reused concurrent stripe customer',
      expect.objectContaining({ stripeCustomerId: 'cus_winner' }),
    );
  });

  it('maps a failing customer creation to a domain error without creating an order', async () => {
    const { deps, orderRepository, logger } = setup({
      sessionGateway: {
        async createCustomer() {
          throw new Error('stripe customer failed');
        },
      },
    });

    const error = await createCheckoutSession(deps, input).catch((caught: unknown) => caught);

    expect(isDomainError(error)).toBe(true);
    expect((error as DomainError).code).toBe('CHECKOUT_SESSION_FAILED');
    expect(orderRepository.orders.size).toBe(0);
    expect(logger.error).toHaveBeenCalled();
  });

  it('rejects invalid items before querying products or Stripe', async () => {
    const { deps, catalog, sessionGateway } = setup();

    await expect(createCheckoutSession(deps, { ...input, items: [] })).rejects.toMatchObject({
      code: 'CHECKOUT_EMPTY',
    });
    await expect(
      createCheckoutSession(deps, { ...input, idempotencyKey: '   ' }),
    ).rejects.toMatchObject({ code: 'CHECKOUT_INVALID_ITEMS' });

    expect(catalog.products.get('product-1')).toBeDefined();
    expect(sessionGateway.calls.createSession).toHaveLength(0);
  });

  it('re-reads the winning order when two requests race on the same key', async () => {
    const { deps, orderRepository, sessionGateway } = setup();
    const winner = await createCheckoutSession(deps, input);
    let findCalls = 0;

    const racingRepository = {
      ...orderRepository,
      async findByIdempotencyKey(key: string) {
        findCalls += 1;

        if (findCalls === 1) {
          return null;
        }

        return orderRepository.findByIdempotencyKey(key);
      },
      async createPending() {
        throw new Error('unique constraint violated');
      },
    };

    const result = await createCheckoutSession(
      { ...deps, orderRepository: racingRepository },
      input,
    );

    expect(result).toEqual(winner);
    expect(orderRepository.orders.size).toBe(1);
    expect(sessionGateway.calls.createSession).toHaveLength(1);
  });
});
