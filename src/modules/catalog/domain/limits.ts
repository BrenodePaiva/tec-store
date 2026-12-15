/**
 * Storefront listings are intentionally capped to keep pages and build output
 * bounded as the catalog grows. Admin listings are paginated separately.
 */
export const DEFAULT_CATALOG_PRODUCTS_LIMIT = 24;
export const HOME_CATALOG_PRODUCTS_LIMIT = 12;
export const OFFERS_PRODUCTS_LIMIT = 24;
export const CATEGORY_PRODUCTS_LIMIT = 24;
export const STATIC_PRODUCT_PARAMS_LIMIT = 50;

export function resolveCatalogLimit(limit: number | undefined, fallback: number): number {
  if (limit === undefined || !Number.isFinite(limit)) {
    return fallback;
  }

  return Math.max(1, Math.trunc(limit));
}
