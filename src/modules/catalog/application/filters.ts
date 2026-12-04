import {
  ADMIN_PRODUCT_STATUS_VALUES,
  ADMIN_PRODUCT_STOCK_VALUES,
  type AdminProductFilters,
} from '@/modules/catalog/domain/filters';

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
