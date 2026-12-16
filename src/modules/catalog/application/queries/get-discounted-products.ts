import { OFFERS_PRODUCTS_LIMIT, resolveCatalogLimit } from '@/modules/catalog/domain/limits';

import type { ProductQueryDeps } from './product-deps';

export async function getDiscountedProducts(
  { productRepository }: ProductQueryDeps,
  options: { limit?: number } = {},
) {
  return productRepository.findDiscounted({
    limit: resolveCatalogLimit(options.limit, OFFERS_PRODUCTS_LIMIT),
  });
}
