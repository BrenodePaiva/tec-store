import type {
  AnalyticsRange,
  CustomerSales,
  DailyRevenuePoint,
  LowStockProduct,
  ProductSales,
  StatusAggregate,
} from '../../domain/types';

export interface AnalyticsRepository {
  getStatusAggregates(range: AnalyticsRange): Promise<StatusAggregate[]>;
  getDailyRevenue(range: AnalyticsRange): Promise<DailyRevenuePoint[]>;
  countStalePending(cutoff: Date): Promise<number>;
  getProductSales(range: AnalyticsRange): Promise<ProductSales[]>;
  getCustomerSales(range: AnalyticsRange): Promise<CustomerSales[]>;
  getLowStockProducts(threshold: number, limit: number): Promise<LowStockProduct[]>;
  hasDemoOrders(range: AnalyticsRange): Promise<boolean>;
}
