import { describe, expect, it } from 'vitest';

import { computePeriodMetrics, emptyStatusCounts, percentChange, ratio } from './metrics';
import type { StatusAggregate } from './types';

const aggregate = (overrides: Partial<StatusAggregate>): StatusAggregate => ({
  status: 'PAID',
  amountCents: 0,
  count: 0,
  ...overrides,
});

describe('ratio', () => {
  it('returns the quotient for a positive denominator', () => {
    expect(ratio(3, 4)).toBe(0.75);
  });

  it('returns null when the denominator is zero', () => {
    expect(ratio(3, 0)).toBeNull();
    expect(ratio(0, 0)).toBeNull();
  });
});

describe('percentChange', () => {
  it('computes the relative change', () => {
    expect(percentChange(120, 100)).toBeCloseTo(0.2);
    expect(percentChange(80, 100)).toBeCloseTo(-0.2);
  });

  it('returns null when the previous value is zero', () => {
    expect(percentChange(10, 0)).toBeNull();
  });
});

describe('computePeriodMetrics', () => {
  it('derives revenue, AOV, approval and refund rates', () => {
    const metrics = computePeriodMetrics([
      aggregate({ status: 'PAID', amountCents: 30000, count: 3 }),
      aggregate({ status: 'REFUNDED', amountCents: 5000, count: 1 }),
      aggregate({ status: 'FAILED', amountCents: 0, count: 1 }),
      aggregate({ status: 'CANCELED', amountCents: 0, count: 2 }),
      aggregate({ status: 'PENDING', amountCents: 0, count: 1 }),
    ]);

    expect(metrics.netRevenueCents).toBe(25000);
    expect(metrics.paidOrders).toBe(3);
    expect(metrics.averageOrderValueCents).toBe(8333);
    expect(metrics.approvalRate).toBe(0.75);
    expect(metrics.refundRate).toBeCloseTo(1 / 3);
  });

  it('returns null rates and AOV when there are no comparable orders', () => {
    const metrics = computePeriodMetrics([]);

    expect(metrics.netRevenueCents).toBe(0);
    expect(metrics.paidOrders).toBe(0);
    expect(metrics.averageOrderValueCents).toBeNull();
    expect(metrics.approvalRate).toBeNull();
    expect(metrics.refundRate).toBeNull();
  });
});

describe('emptyStatusCounts', () => {
  it('starts every status at zero', () => {
    expect(emptyStatusCounts()).toEqual({
      PENDING: 0,
      PAID: 0,
      FAILED: 0,
      CANCELED: 0,
      REFUNDED: 0,
    });
  });
});
