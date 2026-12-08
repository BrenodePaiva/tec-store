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
