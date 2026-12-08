import { buildCustomerInsights } from '../../domain/customer-metrics';
import { resolveRange } from '../../domain/period';
import type { CustomerInsights, RangePreset } from '../../domain/types';
import type { AnalyticsRepository } from '../ports/analytics-repository';

const DEFAULT_LIMIT = 5;

export type CustomerInsightsDeps = {
  analyticsRepository: AnalyticsRepository;
};

export type GetCustomerInsightsInput = {
  preset?: RangePreset;
  now?: Date;
  limit?: number;
};

export async function getCustomerInsights(
  { analyticsRepository }: CustomerInsightsDeps,
  input: GetCustomerInsightsInput = {},
): Promise<CustomerInsights> {
  const { preset = '30d', now = new Date(), limit = DEFAULT_LIMIT } = input;

  const range = resolveRange(preset, now);
  const sales = await analyticsRepository.getCustomerSales(range);

  return buildCustomerInsights(sales, range, limit);
}
