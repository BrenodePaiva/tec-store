import { resolveRange } from '../../domain/period';
import { buildProductPerformance } from '../../domain/product-metrics';
import type { ProductPerformance, RangePreset } from '../../domain/types';
import type { AnalyticsRepository } from '../ports/analytics-repository';

const DEFAULT_TOP_LIMIT = 5;
const DEFAULT_LOW_STOCK_THRESHOLD = 5;
const DEFAULT_LOW_STOCK_LIMIT = 5;

export type ProductPerformanceDeps = {
  analyticsRepository: AnalyticsRepository;
};

export type GetProductPerformanceInput = {
  preset?: RangePreset;
  now?: Date;
  topLimit?: number;
  lowStockThreshold?: number;
  lowStockLimit?: number;
};

export async function getProductPerformance(
  { analyticsRepository }: ProductPerformanceDeps,
  input: GetProductPerformanceInput = {},
): Promise<ProductPerformance> {
  const {
    preset = '30d',
    now = new Date(),
    topLimit = DEFAULT_TOP_LIMIT,
    lowStockThreshold = DEFAULT_LOW_STOCK_THRESHOLD,
    lowStockLimit = DEFAULT_LOW_STOCK_LIMIT,
  } = input;

  const range = resolveRange(preset, now);

  const [sales, lowStock] = await Promise.all([
    analyticsRepository.getProductSales(range),
    analyticsRepository.getLowStockProducts(lowStockThreshold, lowStockLimit),
  ]);

  return buildProductPerformance(sales, lowStock, topLimit);
}
