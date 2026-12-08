import { prisma } from '@/lib/prisma';

import type { AnalyticsRepository } from '../../application/ports/analytics-repository';
import type {
  AnalyticsRange,
  DailyRevenuePoint,
  OrderStatus,
  StatusAggregate,
} from '../../domain/types';

type StatusRow = {
  status: string;
  amountCents: bigint;
  count: bigint;
};

type DailyRow = {
  day: string;
  revenueCents: bigint;
  orders: bigint;
};

/**
 * `orders.createdAt` is a `TIMESTAMP(3)` without timezone stored in UTC. The
 * double `AT TIME ZONE` converts the stored UTC wall clock into the
 * America/Sao_Paulo local day. Range boundaries come in as instants and are
 * converted back to UTC wall clock before comparing, so the query does not
 * depend on the database session timezone.
 */
const rangeFilter = (range: AnalyticsRange) => ({
  from: range.from.toISOString(),
  to: range.to.toISOString(),
});

export const prismaAnalyticsRepository: AnalyticsRepository = {
  async getStatusAggregates(range): Promise<StatusAggregate[]> {
    const bounds = rangeFilter(range);

    const rows = await prisma.$queryRaw<StatusRow[]>`
      SELECT
        "status"::text AS "status",
        COALESCE(SUM("amount"), 0) AS "amountCents",
        COUNT(*) AS "count"
      FROM "orders"
      WHERE "createdAt" >= (${bounds.from}::timestamptz AT TIME ZONE 'UTC')
        AND "createdAt" < (${bounds.to}::timestamptz AT TIME ZONE 'UTC')
      GROUP BY "status"
    `;

    return rows.map((row) => ({
      status: row.status as OrderStatus,
      amountCents: Number(row.amountCents),
      count: Number(row.count),
    }));
  },

  async getDailyRevenue(range): Promise<DailyRevenuePoint[]> {
    const bounds = rangeFilter(range);

    const rows = await prisma.$queryRaw<DailyRow[]>`
      SELECT
        to_char(
          date_trunc('day', "createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'America/Sao_Paulo'),
          'YYYY-MM-DD'
        ) AS "day",
        COALESCE(
          SUM(CASE WHEN "status" = 'PAID' THEN "amount" ELSE 0 END)
          - SUM(CASE WHEN "status" = 'REFUNDED' THEN "amount" ELSE 0 END),
          0
        ) AS "revenueCents",
        COUNT(*) FILTER (WHERE "status" = 'PAID') AS "orders"
      FROM "orders"
      WHERE "createdAt" >= (${bounds.from}::timestamptz AT TIME ZONE 'UTC')
        AND "createdAt" < (${bounds.to}::timestamptz AT TIME ZONE 'UTC')
      GROUP BY 1
      ORDER BY 1
    `;

    return rows.map((row) => ({
      date: row.day,
      revenueCents: Number(row.revenueCents),
      orders: Number(row.orders),
    }));
  },

  async countStalePending(cutoff): Promise<number> {
    return prisma.order.count({
      where: {
        status: 'PENDING',
        createdAt: { lt: cutoff },
      },
    });
  },
};
