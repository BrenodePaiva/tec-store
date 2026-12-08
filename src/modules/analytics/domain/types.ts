export const ORDER_STATUSES = ['PENDING', 'PAID', 'FAILED', 'CANCELED', 'REFUNDED'] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const RANGE_PRESETS = ['7d', '30d', '90d', 'current-month', 'previous-month'] as const;

export type RangePreset = (typeof RANGE_PRESETS)[number];

export type AnalyticsRange = {
  /** Inclusive instant. */
  from: Date;
  /** Exclusive instant. */
  to: Date;
};

export type StatusAggregate = {
  status: OrderStatus;
  amountCents: number;
  count: number;
};

export type DailyRevenuePoint = {
  /** Local date in America/Sao_Paulo, formatted as `YYYY-MM-DD`. */
  date: string;
  revenueCents: number;
  orders: number;
};

export type PeriodMetrics = {
  netRevenueCents: number;
  paidOrders: number;
  averageOrderValueCents: number | null;
  /** PAID / (PAID + FAILED); `null` when the denominator is zero. */
  approvalRate: number | null;
  /** REFUNDED / PAID; `null` when there are no paid orders. */
  refundRate: number | null;
};

export type PaymentHealth = {
  statusCounts: Record<OrderStatus, number>;
  approvalRate: number | null;
  refundRate: number | null;
  stalePendingCount: number;
};

export type RevenueDashboard = {
  preset: RangePreset;
  range: { from: string; to: string };
  previousRange: { from: string; to: string };
  current: PeriodMetrics;
  previous: PeriodMetrics;
  /** Current period revenue per local day, with empty days filled. */
  daily: DailyRevenuePoint[];
  /** Previous period revenue per local day, with empty days filled. */
  dailyPrevious: DailyRevenuePoint[];
  paymentHealth: PaymentHealth;
};

/**
 * Aggregated sales for one product (or one removed-product snapshot) in the
 * period. Revenue and units are net of refunds: PAID minus REFUNDED.
 */
export type ProductSales = {
  productId: string | null;
  name: string;
  slug: string | null;
  imageUrl: string | null;
  categoryName: string | null;
  units: number;
  revenueCents: number;
  /** Distinct orders with a PAID status. */
  orders: number;
};

export type TopProduct = ProductSales & {
  /** Share of the period's total item revenue; `null` when the total is not positive. */
  share: number | null;
};

export type CategoryRevenue = {
  name: string;
  units: number;
  revenueCents: number;
  share: number | null;
};

export type LowStockProduct = {
  id: string;
  name: string;
  slug: string;
  stock: number;
  imageUrl: string | null;
};

export type ProductPerformance = {
  topProducts: TopProduct[];
  categoryRevenue: CategoryRevenue[];
  lowStock: LowStockProduct[];
  totalRevenueCents: number;
};

/**
 * Aggregated purchases for one customer in the period. `firstPaidAt` is the
 * customer's first PAID order across all time, used to tell new from returning.
 */
export type CustomerSales = {
  userId: string;
  name: string;
  email: string;
  paidCents: number;
  paidOrders: number;
  firstPaidAt: Date;
  lastPaidAt: Date;
};

export type CustomerSummary = {
  buyers: number;
  newCustomers: number;
  returningCustomers: number;
  averageSpendCents: number | null;
  /** Returning customers divided by buyers; `null` without buyers. */
  repeatRate: number | null;
};

export type TopCustomer = CustomerSales & {
  /** True when the first PAID order happened inside the selected period. */
  isNew: boolean;
};

export type CustomerInsights = {
  summary: CustomerSummary;
  topCustomers: TopCustomer[];
};
