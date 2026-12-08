import { describe, expect, it } from 'vitest';

import { resolveRange } from '../../domain/period';
import type { DailyRevenuePoint, StatusAggregate } from '../../domain/types';
import { createInMemoryAnalyticsRepository, makeStatusAggregate } from '../testing/fakes';

import { getRevenueDashboard } from './get-revenue-dashboard';

const NOW = new Date('2026-12-08T15:00:00.000Z');
const CURRENT = resolveRange('7d', NOW);
const isCurrentRange = (from: Date) => from.getTime() === CURRENT.from.getTime();

const currentAggregates: StatusAggregate[] = [
  makeStatusAggregate({ status: 'PAID', amountCents: 20000, count: 2 }),
  makeStatusAggregate({ status: 'REFUNDED', amountCents: 5000, count: 1 }),
  makeStatusAggregate({ status: 'FAILED', amountCents: 0, count: 1 }),
  makeStatusAggregate({ status: 'PENDING', amountCents: 0, count: 1 }),
];

const previousAggregates: StatusAggregate[] = [
  makeStatusAggregate({ status: 'PAID', amountCents: 10000, count: 1 }),
];

const currentDaily: DailyRevenuePoint[] = [{ date: '2026-12-05', revenueCents: 15000, orders: 1 }];

const setup = () => {
  const analyticsRepository = createInMemoryAnalyticsRepository({
    async getStatusAggregates(range) {
      return isCurrentRange(range.from) ? currentAggregates : previousAggregates;
    },
    async getDailyRevenue(range) {
      return isCurrentRange(range.from) ? currentDaily : [];
    },
    async countStalePending() {
      return 2;
    },
  });

  return { analyticsRepository };
};

describe('getRevenueDashboard', () => {
  it('computes current and previous period metrics', async () => {
    const dashboard = await getRevenueDashboard(setup(), { preset: '7d', now: NOW });

    expect(dashboard.preset).toBe('7d');
    expect(dashboard.range.from).toBe('2026-12-02T03:00:00.000Z');
    expect(dashboard.current.netRevenueCents).toBe(15000);
    expect(dashboard.current.paidOrders).toBe(2);
    expect(dashboard.previous.netRevenueCents).toBe(10000);
    expect(dashboard.current.approvalRate).toBeCloseTo(2 / 3);
  });

  it('fills the daily series with empty days', async () => {
    const dashboard = await getRevenueDashboard(setup(), { preset: '7d', now: NOW });

    expect(dashboard.daily).toHaveLength(7);
    expect(dashboard.dailyPrevious).toHaveLength(7);
    expect(dashboard.daily.find((point) => point.date === '2026-12-05')).toEqual(currentDaily[0]);
    expect(dashboard.daily.find((point) => point.date === '2026-12-06')).toEqual({
      date: '2026-12-06',
      revenueCents: 0,
      orders: 0,
    });
  });

  it('reports payment health from the current period', async () => {
    const dashboard = await getRevenueDashboard(setup(), { preset: '7d', now: NOW });

    expect(dashboard.paymentHealth.statusCounts).toMatchObject({
      PAID: 2,
      REFUNDED: 1,
      FAILED: 1,
      PENDING: 1,
      CANCELED: 0,
    });
    expect(dashboard.paymentHealth.stalePendingCount).toBe(2);
    expect(dashboard.paymentHealth.approvalRate).toBeCloseTo(2 / 3);
  });
});
