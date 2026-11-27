import type { Prisma } from '@/generated/prisma/client';

export const ADMIN_PRODUCT_STATUS_VALUES = ['active', 'inactive'] as const;
export const ADMIN_PRODUCT_STOCK_VALUES = ['in', 'out'] as const;

export type AdminProductStatus = (typeof ADMIN_PRODUCT_STATUS_VALUES)[number];
export type AdminProductStock = (typeof ADMIN_PRODUCT_STOCK_VALUES)[number];

export type AdminProductFilters = {
  q?: string;
  category?: string;
  status?: AdminProductStatus;
  stock?: AdminProductStock;
};

type RawSearchParams = Record<string, string | string[] | undefined>;

function parseSingle(value: string | string[] | undefined): string | undefined {
  if (value === undefined) return undefined;
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw.trim();
  return trimmed === '' ? undefined : trimmed;
}

function parseEnum<T extends string>(
  value: string | string[] | undefined,
  allowed: readonly T[],
): T | undefined {
  const single = parseSingle(value);
  if (!single) return undefined;
  return allowed.includes(single as T) ? (single as T) : undefined;
}

export function parseAdminProductFilters(searchParams: RawSearchParams): AdminProductFilters {
  return {
    q: parseSingle(searchParams.q),
    category: parseSingle(searchParams.category),
    status: parseEnum(searchParams.status, ADMIN_PRODUCT_STATUS_VALUES),
    stock: parseEnum(searchParams.stock, ADMIN_PRODUCT_STOCK_VALUES),
  };
}

export function parseAdminProductsPage(searchParams: RawSearchParams): number {
  const raw = parseSingle(searchParams.page);
  if (!raw) return 1;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function hasActiveFilters(filters: AdminProductFilters): boolean {
  return !!(filters.q || filters.category || filters.status || filters.stock);
}

export function buildAdminProductsWhere(filters: AdminProductFilters): Prisma.ProductWhereInput {
  const conditions: Prisma.ProductWhereInput[] = [];

  if (filters.q) {
    conditions.push({
      OR: [
        { name: { contains: filters.q, mode: 'insensitive' } },
        { slug: { contains: filters.q, mode: 'insensitive' } },
      ],
    });
  }

  if (filters.category) {
    conditions.push({ category: { slug: filters.category } });
  }

  if (filters.status) {
    conditions.push({ isActive: filters.status === 'active' });
  }

  if (filters.stock) {
    conditions.push(filters.stock === 'in' ? { stock: { gt: 0 } } : { stock: 0 });
  }

  if (conditions.length === 0) return {};

  return conditions.length === 1 ? conditions[0] : { AND: conditions };
}

export type AdminCategoryOption = {
  id: string;
  name: string;
  slug: string;
};
