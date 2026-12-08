import { prisma } from '@/lib/prisma';

import type { AnalyticsRepository } from '../../application/ports/analytics-repository';
import type {
  AnalyticsRange,
  CustomerSales,
  DailyRevenuePoint,
  LowStockProduct,
  OrderStatus,
  ProductSales,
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

type ProductSalesRow = {
  productId: string | null;
  name: string;
  slug: string | null;
  imageUrl: string | null;
  categoryName: string | null;
  units: bigint;
  revenueCents: bigint;
  orders: bigint;
};

type CustomerSalesRow = {
  userId: string;
  name: string;
  email: string;
  paidCents: bigint;
  paidOrders: bigint;
  firstPaidAt: Date;
  lastPaidAt: Date;
};

type DemoRow = {
  hasDemo: boolean;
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

  async getProductSales(range): Promise<ProductSales[]> {
    const bounds = rangeFilter(range);

    const rows = await prisma.$queryRaw<ProductSalesRow[]>`
      SELECT
        oi."productId" AS "productId",
        COALESCE(p."name", oi."productName") AS "name",
        COALESCE(p."slug", oi."productSlug") AS "slug",
        MAX(COALESCE(oi."productImageUrl", img."imageUrl")) AS "imageUrl",
        c."name" AS "categoryName",
        SUM(CASE WHEN o."status" = 'PAID' THEN oi."quantity" ELSE -oi."quantity" END) AS "units",
        SUM(CASE WHEN o."status" = 'PAID' THEN oi."subtotal" ELSE -oi."subtotal" END) AS "revenueCents",
        COUNT(DISTINCT oi."orderId") FILTER (WHERE o."status" = 'PAID') AS "orders"
      FROM "order_items" oi
      JOIN "orders" o ON o."id" = oi."orderId"
      LEFT JOIN "Product" p ON p."id" = oi."productId"
      LEFT JOIN "Category" c ON c."id" = p."categoryId"
      LEFT JOIN LATERAL (
        SELECT pi."imageUrl"
        FROM "ProductImage" pi
        WHERE pi."productId" = p."id"
        ORDER BY pi."isPrimary" DESC, pi."id" ASC
        LIMIT 1
      ) img ON TRUE
      WHERE o."status" IN ('PAID', 'REFUNDED')
        AND o."createdAt" >= (${bounds.from}::timestamptz AT TIME ZONE 'UTC')
        AND o."createdAt" < (${bounds.to}::timestamptz AT TIME ZONE 'UTC')
      GROUP BY
        oi."productId",
        COALESCE(p."name", oi."productName"),
        COALESCE(p."slug", oi."productSlug"),
        c."name"
    `;

    return rows.map((row) => ({
      productId: row.productId,
      name: row.name,
      slug: row.slug,
      imageUrl: row.imageUrl,
      categoryName: row.categoryName,
      units: Number(row.units),
      revenueCents: Number(row.revenueCents),
      orders: Number(row.orders),
    }));
  },

  async getCustomerSales(range): Promise<CustomerSales[]> {
    const bounds = rangeFilter(range);

    const rows = await prisma.$queryRaw<CustomerSalesRow[]>`
      SELECT
        u."id" AS "userId",
        u."name" AS "name",
        u."email" AS "email",
        SUM(o."amount") AS "paidCents",
        COUNT(*) AS "paidOrders",
        f."firstPaidAt" AS "firstPaidAt",
        MAX(o."createdAt") AS "lastPaidAt"
      FROM "orders" o
      JOIN "user" u ON u."id" = o."userId"
      JOIN (
        SELECT "userId", MIN("createdAt") AS "firstPaidAt"
        FROM "orders"
        WHERE "status" = 'PAID'
        GROUP BY "userId"
      ) f ON f."userId" = o."userId"
      WHERE o."status" = 'PAID'
        AND o."createdAt" >= (${bounds.from}::timestamptz AT TIME ZONE 'UTC')
        AND o."createdAt" < (${bounds.to}::timestamptz AT TIME ZONE 'UTC')
      GROUP BY u."id", u."name", u."email", f."firstPaidAt"
    `;

    return rows.map((row) => ({
      userId: row.userId,
      name: row.name,
      email: row.email,
      paidCents: Number(row.paidCents),
      paidOrders: Number(row.paidOrders),
      firstPaidAt: new Date(row.firstPaidAt),
      lastPaidAt: new Date(row.lastPaidAt),
    }));
  },

  async getLowStockProducts(threshold, limit): Promise<LowStockProduct[]> {
    const products = await prisma.product.findMany({
      where: { isActive: true, stock: { lte: threshold } },
      orderBy: [{ stock: 'asc' }, { name: 'asc' }],
      take: limit,
      select: {
        id: true,
        name: true,
        slug: true,
        stock: true,
        images: {
          orderBy: [{ isPrimary: 'desc' }, { id: 'asc' }],
          take: 1,
          select: { imageUrl: true },
        },
      },
    });

    return products.map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      stock: product.stock,
      imageUrl: product.images[0]?.imageUrl ?? null,
    }));
  },

  async hasDemoOrders(range): Promise<boolean> {
    const bounds = rangeFilter(range);

    const rows = await prisma.$queryRaw<DemoRow[]>`
      SELECT EXISTS (
        SELECT 1
        FROM "orders"
        WHERE "createdAt" >= (${bounds.from}::timestamptz AT TIME ZONE 'UTC')
          AND "createdAt" < (${bounds.to}::timestamptz AT TIME ZONE 'UTC')
          AND "metadata"->>'demoSeed' IS NOT NULL
      ) AS "hasDemo"
    `;

    return rows[0]?.hasDemo ?? false;
  },
};
