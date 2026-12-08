import 'server-only';

import {
  getCustomerInsights as getCustomerInsightsQuery,
  type GetCustomerInsightsInput,
} from './application/queries/get-customer-insights';
import {
  getProductPerformance as getProductPerformanceQuery,
  type GetProductPerformanceInput,
} from './application/queries/get-product-performance';
import {
  getRevenueDashboard as getRevenueDashboardQuery,
  type GetRevenueDashboardInput,
} from './application/queries/get-revenue-dashboard';
import {
  hasDemoOrders as hasDemoOrdersQuery,
  type HasDemoOrdersInput,
} from './application/queries/has-demo-orders';
import { prismaAnalyticsRepository } from './infrastructure/prisma/analytics-repository';

export const getRevenueDashboard = (input?: GetRevenueDashboardInput) =>
  getRevenueDashboardQuery({ analyticsRepository: prismaAnalyticsRepository }, input);

export const getProductPerformance = (input?: GetProductPerformanceInput) =>
  getProductPerformanceQuery({ analyticsRepository: prismaAnalyticsRepository }, input);

export const getCustomerInsights = (input?: GetCustomerInsightsInput) =>
  getCustomerInsightsQuery({ analyticsRepository: prismaAnalyticsRepository }, input);

export const hasDemoOrders = (input?: HasDemoOrdersInput) =>
  hasDemoOrdersQuery({ analyticsRepository: prismaAnalyticsRepository }, input);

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
  CategoryRevenue,
  CustomerInsights,
  CustomerSales,
  CustomerSummary,
  DailyRevenuePoint,
  LowStockProduct,
  OrderStatus,
  PaymentHealth,
  PeriodMetrics,
  ProductPerformance,
  ProductSales,
  RangePreset,
  RevenueDashboard,
  StatusAggregate,
  TopCustomer,
  TopProduct,
} from './domain';
export type { GetCustomerInsightsInput } from './application/queries/get-customer-insights';
export type { GetProductPerformanceInput } from './application/queries/get-product-performance';
export type { GetRevenueDashboardInput } from './application/queries/get-revenue-dashboard';
export type { HasDemoOrdersInput } from './application/queries/has-demo-orders';
