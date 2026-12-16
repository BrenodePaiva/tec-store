import { describe, expect, it, vi } from 'vitest';

import {
  createFakeApplyOrderStatus,
  createFakeCheckoutSessionStatusGateway,
  createFakeOrderQueryRepository,
  makeOrderQueryRecord,
} from '../testing/query-fakes';

import { getAdminOrders } from './get-admin-orders';

const NOW = new Date('2026-12-15T12:00:00.000Z');
const recentDate = (minutesAgo = 5) => new Date(NOW.getTime() - minutesAgo * 60 * 1000);
const noopLogger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

function makeAdminOrder(index: number, overrides: Parameters<typeof makeOrderQueryRecord>[0] = {}) {
  return makeOrderQueryRecord({
    id: `order-${index}`,
    status: 'PAID',
    customerEmail: 'buyer@test.com',
    createdAt: recentDate(index + 1),
    stripeSessionId: `cs_${index}`,
    ...overrides,
  });
}

describe('getAdminOrders query', () => {
  it('filters, paginates and counts in the repository using parsed filters', async () => {
    const fake = createFakeOrderQueryRepository([
      makeAdminOrder(1, { customerEmail: 'buyer@test.com', status: 'PAID' }),
      makeAdminOrder(2, { customerEmail: 'Buyer@test.com', status: 'PAID' }),
      makeAdminOrder(3, { customerEmail: 'buyer@test.com', status: 'PENDING' }),
      makeAdminOrder(4, { customerEmail: 'other@test.com', status: 'PAID' }),
    ]);
    const gateway = createFakeCheckoutSessionStatusGateway();
    const apply = createFakeApplyOrderStatus();

    const result = await getAdminOrders(
      {
        orderQueryRepository: fake.repository,
        sessionStatusGateway: gateway.gateway,
        applyOrderStatus: apply.applyOrderStatus,
        logger: noopLogger,
        now: () => NOW,
      },
      { email: '  buyer@test.com ', status: 'paid', page: 1 },
    );

    expect(fake.calls.countAdminOrders).toEqual([{ email: 'buyer@test.com', status: 'PAID' }]);
    expect(fake.calls.findAdminOrders[0]).toEqual({
      filters: { email: 'buyer@test.com', status: 'PAID' },
      skip: 0,
      take: 10,
    });
    expect(result).toMatchObject({
      total: 2,
      page: 1,
      pageSize: 10,
      totalPages: 1,
    });
    expect(result.orders.map((order) => order.id)).toEqual(['order-1', 'order-2']);
  });

  it('ignores unknown status filters and trims empty email filters', async () => {
    const fake = createFakeOrderQueryRepository([makeAdminOrder(1)]);
    const gateway = createFakeCheckoutSessionStatusGateway();

    await getAdminOrders(
      {
        orderQueryRepository: fake.repository,
        sessionStatusGateway: gateway.gateway,
        applyOrderStatus: createFakeApplyOrderStatus().applyOrderStatus,
        logger: noopLogger,
        now: () => NOW,
      },
      { email: '   ', status: 'UNKNOWN' },
    );

    expect(fake.calls.countAdminOrders).toEqual([{}]);
    expect(fake.calls.findAdminOrders[0]?.filters).toEqual({});
  });

  it('clamps an out-of-range page to the last page', async () => {
    const fake = createFakeOrderQueryRepository(
      Array.from({ length: 12 }, (_, index) => makeAdminOrder(index + 1)),
    );
    const gateway = createFakeCheckoutSessionStatusGateway();

    const result = await getAdminOrders(
      {
        orderQueryRepository: fake.repository,
        sessionStatusGateway: gateway.gateway,
        applyOrderStatus: createFakeApplyOrderStatus().applyOrderStatus,
        logger: noopLogger,
        now: () => NOW,
      },
      { page: 99 },
    );

    expect(result.page).toBe(2);
    expect(result.totalPages).toBe(2);
    expect(result.orders).toHaveLength(2);
    expect(fake.calls.findAdminOrders.map((call) => [call.skip, call.take])).toEqual([
      [980, 10],
      [10, 10],
    ]);
  });

  it('reconciles only recent pending orders on the current page', async () => {
    const fake = createFakeOrderQueryRepository([
      makeAdminOrder(1, {
        status: 'PENDING',
        stripeSessionId: 'cs_recent',
        createdAt: recentDate(1),
      }),
      makeAdminOrder(2, {
        status: 'PENDING',
        stripeSessionId: 'cs_old',
        createdAt: new Date(NOW.getTime() - 48 * 60 * 60 * 1000),
      }),
      makeAdminOrder(3, { status: 'PAID', stripeSessionId: 'cs_paid' }),
    ]);
    const gateway = createFakeCheckoutSessionStatusGateway({
      statuses: { cs_recent: 'PAID', cs_old: 'PAID', cs_paid: 'PAID' },
    });
    const apply = createFakeApplyOrderStatus();

    const result = await getAdminOrders({
      orderQueryRepository: fake.repository,
      sessionStatusGateway: gateway.gateway,
      applyOrderStatus: apply.applyOrderStatus,
      logger: noopLogger,
      now: () => NOW,
    });

    expect(gateway.calls).toEqual(['cs_recent']);
    expect(apply.calls).toEqual([{ orderId: 'order-1', targetStatus: 'PAID' }]);
    expect(result.orders.find((order) => order.id === 'order-1')?.status).toBe('PAID');
    expect(result.orders.find((order) => order.id === 'order-2')?.status).toBe('PENDING');
  });
});
