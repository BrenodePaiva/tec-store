import type { StatusAggregate } from '../../domain/types';
import type { AnalyticsRepository } from '../ports/analytics-repository';

export function makeStatusAggregate(overrides: Partial<StatusAggregate> = {}): StatusAggregate {
  return {
    status: 'PAID',
    amountCents: 0,
    count: 0,
    ...overrides,
  };
}

export function createInMemoryAnalyticsRepository(
  overrides: Partial<AnalyticsRepository> = {},
): AnalyticsRepository {
  return {
    async getStatusAggregates() {
      return [];
    },
    async getDailyRevenue() {
      return [];
    },
    async countStalePending() {
      return 0;
    },
    async getProductSales() {
      return [];
    },
    async getCustomerSales() {
      return [];
    },
    async getLowStockProducts() {
      return [];
    },
    async hasDemoOrders() {
      return false;
    },
    ...overrides,
  };
}
