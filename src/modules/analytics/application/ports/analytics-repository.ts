import type { AnalyticsRange, DailyRevenuePoint, StatusAggregate } from '../../domain/types';

export interface AnalyticsRepository {
  getStatusAggregates(range: AnalyticsRange): Promise<StatusAggregate[]>;
  getDailyRevenue(range: AnalyticsRange): Promise<DailyRevenuePoint[]>;
  countStalePending(cutoff: Date): Promise<number>;
}
