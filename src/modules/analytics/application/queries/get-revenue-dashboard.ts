import { computePeriodMetrics, emptyStatusCounts } from '../../domain/metrics';
import { eachDayInRange, previousRange, resolveRange } from '../../domain/period';
import type {
  AnalyticsRange,
  DailyRevenuePoint,
  PaymentHealth,
  RangePreset,
  RevenueDashboard,
} from '../../domain/types';
import type { AnalyticsRepository } from '../ports/analytics-repository';

const DEFAULT_STALE_PENDING_MINUTES = 30;

export type AnalyticsQueryDeps = {
  analyticsRepository: AnalyticsRepository;
};

export type GetRevenueDashboardInput = {
  preset?: RangePreset;
  now?: Date;
  /** Orders pending for longer than this are considered stale. */
  stalePendingMinutes?: number;
};

export function fillDailySeries(
  range: AnalyticsRange,
  points: readonly DailyRevenuePoint[],
): DailyRevenuePoint[] {
  const byDate = new Map(points.map((point) => [point.date, point]));

  return eachDayInRange(range).map(
    (date) => byDate.get(date) ?? { date, revenueCents: 0, orders: 0 },
  );
}

export async function getRevenueDashboard(
  { analyticsRepository }: AnalyticsQueryDeps,
  input: GetRevenueDashboardInput = {},
): Promise<RevenueDashboard> {
  const {
    preset = '30d',
    now = new Date(),
    stalePendingMinutes = DEFAULT_STALE_PENDING_MINUTES,
  } = input;

  const range = resolveRange(preset, now);
  const previous = previousRange(range);
  const staleCutoff = new Date(now.getTime() - stalePendingMinutes * 60_000);

  const [currentAggregates, previousAggregates, daily, dailyPrevious, stalePendingCount] =
    await Promise.all([
      analyticsRepository.getStatusAggregates(range),
      analyticsRepository.getStatusAggregates(previous),
      analyticsRepository.getDailyRevenue(range),
      analyticsRepository.getDailyRevenue(previous),
      analyticsRepository.countStalePending(staleCutoff),
    ]);

  const current = computePeriodMetrics(currentAggregates);
  const previousMetrics = computePeriodMetrics(previousAggregates);

  const statusCounts = emptyStatusCounts();
  for (const aggregate of currentAggregates) {
    statusCounts[aggregate.status] = aggregate.count;
  }

  const paymentHealth: PaymentHealth = {
    statusCounts,
    approvalRate: current.approvalRate,
    refundRate: current.refundRate,
    stalePendingCount,
  };

  return {
    preset,
    range: { from: range.from.toISOString(), to: range.to.toISOString() },
    previousRange: {
      from: previous.from.toISOString(),
      to: previous.to.toISOString(),
    },
    current,
    previous: previousMetrics,
    daily: fillDailySeries(range, daily),
    dailyPrevious: fillDailySeries(previous, dailyPrevious),
    paymentHealth,
  };
}
