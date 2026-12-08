import 'server-only';

import {
  getRevenueDashboard as getRevenueDashboardQuery,
  type GetRevenueDashboardInput,
} from './application/queries/get-revenue-dashboard';
import { prismaAnalyticsRepository } from './infrastructure/prisma/analytics-repository';

export const getRevenueDashboard = (input?: GetRevenueDashboardInput) =>
  getRevenueDashboardQuery({ analyticsRepository: prismaAnalyticsRepository }, input);

export {
  eachDayInRange,
  ORDER_STATUSES,
  parseRangePreset,
  percentChange,
  previousRange,
  RANGE_PRESETS,
  ratio,
  resolveRange,
} from './domain';
export type {
  AnalyticsRange,
  DailyRevenuePoint,
  OrderStatus,
  PaymentHealth,
  PeriodMetrics,
  RangePreset,
  RevenueDashboard,
  StatusAggregate,
} from './domain';
export type { GetRevenueDashboardInput } from './application/queries/get-revenue-dashboard';
