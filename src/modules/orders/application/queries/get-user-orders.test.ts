import { describe, expect, it, vi } from 'vitest';

import {
  createFakeApplyOrderStatus,
  createFakeCheckoutSessionStatusGateway,
  createFakeOrderQueryRepository,
  createFakeReviewRatingReader,
  makeOrderQueryRecord,
} from '../testing/query-fakes';

import { getUserOrders } from './get-user-orders';

const NOW = new Date('2026-12-15T12:00:00.000Z');
const noopLogger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

function makeUserOrder(index: number, overrides: Parameters<typeof makeOrderQueryRecord>[0] = {}) {
  return makeOrderQueryRecord({
    id: `order-${index}`,
    userId: 'user-1',
    status: 'PAID',
    createdAt: new Date(NOW.getTime() - index * 60 * 1000),
    stripeSessionId: `cs_${index}`,
    ...overrides,
  });
}

describe('getUserOrders query', () => {
  it('caps the query at 50 orders for the current user', async () => {
    const seed = [
      ...Array.from({ length: 55 }, (_, index) => makeUserOrder(index + 1)),
      makeOrderQueryRecord({
        id: 'other-user',
        userId: 'user-2',
        status: 'PAID',
        createdAt: new Date(NOW.getTime() - 10 * 60 * 1000),
      }),
    ];
    const fake = createFakeOrderQueryRepository(seed);
    const gateway = createFakeCheckoutSessionStatusGateway();
    const ratings = createFakeReviewRatingReader();

    const orders = await getUserOrders(
      {
        orderQueryRepository: fake.repository,
        reviewRatingReader: ratings,
        sessionStatusGateway: gateway.gateway,
        applyOrderStatus: createFakeApplyOrderStatus().applyOrderStatus,
        logger: noopLogger,
        now: () => NOW,
      },
      'user-1',
    );

    expect(fake.calls.findUserOrders).toEqual([{ userId: 'user-1', take: 50 }]);
    expect(orders).toHaveLength(50);
    expect(orders.every((order) => order.id !== 'other-user')).toBe(true);
  });

  it('enriches items with the user review ratings', async () => {
    const fake = createFakeOrderQueryRepository([
      makeUserOrder(1),
      makeUserOrder(2, {
        items: [
          {
            productId: null,
            productSlug: null,
            quantity: 1,
            name: 'Produto removido',
            imageUrl: null,
            unitPrice: { amount: 1000, currency: 'BRL' },
            discountPercentage: 0,
            subtotal: { amount: 1000, currency: 'BRL' },
          },
        ],
      }),
    ]);
    const ratings = createFakeReviewRatingReader({ 'user-1': { 'product-1': 5 } });

    const orders = await getUserOrders(
      {
        orderQueryRepository: fake.repository,
        reviewRatingReader: ratings,
        sessionStatusGateway: createFakeCheckoutSessionStatusGateway().gateway,
        applyOrderStatus: createFakeApplyOrderStatus().applyOrderStatus,
        logger: noopLogger,
        now: () => NOW,
      },
      'user-1',
    );

    expect(ratings.calls).toEqual([{ userId: 'user-1', productIds: ['product-1'] }]);
    expect(orders.find((order) => order.id === 'order-1')?.items[0]).toMatchObject({
      reviewed: true,
      reviewRating: 5,
    });
    expect(orders.find((order) => order.id === 'order-2')?.items[0]).toMatchObject({
      reviewed: false,
      reviewRating: null,
    });
  });

  it('reconciles only recent pending orders and maps the new status', async () => {
    const fake = createFakeOrderQueryRepository([
      makeUserOrder(1, {
        status: 'PENDING',
        stripeSessionId: 'cs_recent',
        createdAt: new Date(NOW.getTime() - 5 * 60 * 1000),
      }),
      makeUserOrder(2, {
        status: 'PENDING',
        stripeSessionId: 'cs_old',
        createdAt: new Date(NOW.getTime() - 30 * 60 * 60 * 1000),
      }),
    ]);
    const gateway = createFakeCheckoutSessionStatusGateway({
      statuses: { cs_recent: 'CANCELED', cs_old: 'CANCELED' },
    });
    const apply = createFakeApplyOrderStatus();

    const orders = await getUserOrders(
      {
        orderQueryRepository: fake.repository,
        reviewRatingReader: createFakeReviewRatingReader(),
        sessionStatusGateway: gateway.gateway,
        applyOrderStatus: apply.applyOrderStatus,
        logger: noopLogger,
        now: () => NOW,
      },
      'user-1',
    );

    expect(gateway.calls).toEqual(['cs_recent']);
    expect(apply.calls).toEqual([{ orderId: 'order-1', targetStatus: 'CANCELED' }]);
    expect(orders).toHaveLength(2);
    expect(orders.find((order) => order.id === 'order-1')?.status).toBe('CANCELED');
  });
});
