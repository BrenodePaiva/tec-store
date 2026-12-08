import { resolveRange } from '../../domain/period';
import type { RangePreset } from '../../domain/types';
import type { AnalyticsRepository } from '../ports/analytics-repository';

export type DemoOrdersDeps = {
  analyticsRepository: AnalyticsRepository;
};

export type HasDemoOrdersInput = {
  preset?: RangePreset;
  now?: Date;
};

/** Whether the period contains orders created by the demo seed. */
export async function hasDemoOrders(
  { analyticsRepository }: DemoOrdersDeps,
  input: HasDemoOrdersInput = {},
): Promise<boolean> {
  const { preset = '30d', now = new Date() } = input;

  return analyticsRepository.hasDemoOrders(resolveRange(preset, now));
}
