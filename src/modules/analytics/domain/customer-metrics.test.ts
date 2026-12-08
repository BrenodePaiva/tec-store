import { describe, expect, it } from 'vitest';

import { buildCustomerInsights } from './customer-metrics';
import type { AnalyticsRange, CustomerSales } from './types';

const RANGE: AnalyticsRange = {
  from: new Date('2026-12-01T03:00:00.000Z'),
  to: new Date('2026-12-08T03:00:00.000Z'),
};

const customer = (overrides: Partial<CustomerSales> = {}): CustomerSales => ({
  userId: 'user-1',
  name: 'Cliente',
  email: 'cliente@teste.com',
  paidCents: 1000,
  paidOrders: 1,
  firstPaidAt: new Date('2026-11-01T12:00:00.000Z'),
  lastPaidAt: new Date('2026-12-05T12:00:00.000Z'),
  ...overrides,
});

describe('buildCustomerInsights', () => {
  it('separates new and returning buyers and computes the average spend', () => {
    const insights = buildCustomerInsights(
      [
        customer({ userId: 'a', paidCents: 3000, firstPaidAt: new Date('2026-12-02T12:00:00Z') }),
        customer({ userId: 'b', paidCents: 2000, firstPaidAt: RANGE.from }),
        customer({ userId: 'c', paidCents: 1000, firstPaidAt: new Date('2026-10-01T12:00:00Z') }),
      ],
      RANGE,
    );

    expect(insights.summary).toEqual({
      buyers: 3,
      newCustomers: 2,
      returningCustomers: 1,
      averageSpendCents: 2000,
      repeatRate: 1 / 3,
    });
  });

  it('ranks customers by paid amount and tags the new ones', () => {
    const insights = buildCustomerInsights(
      [
        customer({ userId: 'a', name: 'A', paidCents: 3000 }),
        customer({
          userId: 'b',
          name: 'B',
          paidCents: 5000,
          firstPaidAt: new Date('2026-12-03T12:00:00Z'),
        }),
        customer({ userId: 'c', name: 'C', paidCents: 1000 }),
      ],
      RANGE,
      2,
    );

    expect(insights.topCustomers.map((entry) => entry.name)).toEqual(['B', 'A']);
    expect(insights.topCustomers[0]?.isNew).toBe(true);
    expect(insights.topCustomers[1]?.isNew).toBe(false);
  });

  it('returns null rates and average when there are no buyers', () => {
    const insights = buildCustomerInsights([], RANGE);

    expect(insights.summary).toEqual({
      buyers: 0,
      newCustomers: 0,
      returningCustomers: 0,
      averageSpendCents: null,
      repeatRate: null,
    });
    expect(insights.topCustomers).toHaveLength(0);
  });
});
