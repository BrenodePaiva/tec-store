import {
  DEFAULT_CATALOG_PRODUCTS_LIMIT,
  resolveCatalogLimit,
} from '@/modules/catalog/domain/limits';

import type { ProductQueryDeps } from './product-deps';

export async function getProducts(
  { productRepository }: ProductQueryDeps,
  options: { limit?: number } = {},
) {
  return productRepository.findAllActive({
    limit: resolveCatalogLimit(options.limit, DEFAULT_CATALOG_PRODUCTS_LIMIT),
  });
}
