import type { OrderStatus, PeriodMetrics, StatusAggregate } from './types';

/** Safe division: returns `null` when the denominator is zero or negative. */
export const ratio = (numerator: number, denominator: number): number | null =>
  denominator > 0 ? numerator / denominator : null;

/** Relative change over the previous value; `null` when the base is zero. */
export const percentChange = (current: number, previous: number): number | null => {
  if (previous === 0) return null;

  return (current - previous) / previous;
};

export function emptyStatusCounts(): Record<OrderStatus, number> {
  return {
    PENDING: 0,
    PAID: 0,
    FAILED: 0,
    CANCELED: 0,
    REFUNDED: 0,
  };
}

export function computePeriodMetrics(aggregates: readonly StatusAggregate[]): PeriodMetrics {
  let paidCount = 0;
  let paidAmount = 0;
  let refundedCount = 0;
  let refundedAmount = 0;
  let failedCount = 0;

  for (const aggregate of aggregates) {
    switch (aggregate.status) {
      case 'PAID':
        paidCount += aggregate.count;
        paidAmount += aggregate.amountCents;
        break;
      case 'REFUNDED':
        refundedCount += aggregate.count;
        refundedAmount += aggregate.amountCents;
        break;
      case 'FAILED':
        failedCount += aggregate.count;
        break;
      default:
        break;
    }
  }

  const netRevenueCents = paidAmount - refundedAmount;

  return {
    netRevenueCents,
    paidOrders: paidCount,
    averageOrderValueCents: paidCount > 0 ? Math.round(netRevenueCents / paidCount) : null,
    approvalRate: ratio(paidCount, paidCount + failedCount),
    refundRate: ratio(refundedCount, paidCount),
  };
}
