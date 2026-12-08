import { describe, expect, it, vi } from 'vitest';

import { resolveRange } from '../../domain/period';
import type { CustomerSales } from '../../domain/types';
import type { AnalyticsRepository } from '../ports/analytics-repository';
import { createInMemoryAnalyticsRepository } from '../testing/fakes';

import { getCustomerInsights } from './get-customer-insights';

const NOW = new Date('2026-12-08T15:00:00.000Z');

const sales: CustomerSales[] = [
  {
    userId: 'a',
    name: 'Ana',
    email: 'ana@teste.com',
    paidCents: 20000,
    paidOrders: 2,
    firstPaidAt: new Date('2026-11-01T12:00:00.000Z'),
    lastPaidAt: new Date('2026-12-05T12:00:00.000Z'),
  },
  {
    userId: 'b',
    name: 'Beto',
    email: 'beto@teste.com',
    paidCents: 10000,
    paidOrders: 1,
    firstPaidAt: new Date('2026-12-03T12:00:00.000Z'),
    lastPaidAt: new Date('2026-12-03T12:00:00.000Z'),
  },
];

describe('getCustomerInsights', () => {
  it('resolves the period and composes the customer metrics', async () => {
    const getCustomerSales = vi
      .fn<AnalyticsRepository['getCustomerSales']>()
      .mockResolvedValue(sales);

    const insights = await getCustomerInsights(
      { analyticsRepository: createInMemoryAnalyticsRepository({ getCustomerSales }) },
      { preset: '7d', now: NOW, limit: 1 },
    );

    const expected = resolveRange('7d', NOW);
    const received = getCustomerSales.mock.calls[0]?.[0];

    expect(received?.from).toEqual(expected.from);
    expect(received?.to).toEqual(expected.to);
    expect(insights.summary.buyers).toBe(2);
    expect(insights.summary.newCustomers).toBe(1);
    expect(insights.summary.averageSpendCents).toBe(15000);
    expect(insights.topCustomers).toHaveLength(1);
    expect(insights.topCustomers[0]?.name).toBe('Ana');
  });
});
