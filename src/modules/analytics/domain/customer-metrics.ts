import { ratio } from './metrics';
import type { AnalyticsRange, CustomerInsights, CustomerSales, TopCustomer } from './types';

const compareCustomers = (a: CustomerSales, b: CustomerSales): number =>
  b.paidCents - a.paidCents ||
  b.paidOrders - a.paidOrders ||
  b.lastPaidAt.getTime() - a.lastPaidAt.getTime();

/**
 * Builds the customer summary and ranking. New customers are those whose first
 * PAID order (across all time) happened inside the selected range; everyone
 * else buying in the range is returning.
 */
export function buildCustomerInsights(
  sales: readonly CustomerSales[],
  range: AnalyticsRange,
  limit = 5,
): CustomerInsights {
  const buyers = sales.length;
  const totalPaidCents = sales.reduce((total, sale) => total + sale.paidCents, 0);
  const newCustomers = sales.filter(
    (sale) => sale.firstPaidAt.getTime() >= range.from.getTime(),
  ).length;
  const returningCustomers = buyers - newCustomers;

  const topCustomers: TopCustomer[] = [...sales]
    .filter((sale) => sale.paidCents > 0)
    .sort(compareCustomers)
    .slice(0, limit)
    .map((sale) => ({
      ...sale,
      isNew: sale.firstPaidAt.getTime() >= range.from.getTime(),
    }));

  return {
    summary: {
      buyers,
      newCustomers,
      returningCustomers,
      averageSpendCents: buyers > 0 ? Math.round(totalPaidCents / buyers) : null,
      repeatRate: ratio(returningCustomers, buyers),
    },
    topCustomers,
  };
}
