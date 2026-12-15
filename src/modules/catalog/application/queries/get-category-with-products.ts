import { CATEGORY_PRODUCTS_LIMIT, resolveCatalogLimit } from '@/modules/catalog/domain/limits';

import type { CategoryQueryDeps } from './category-deps';

export async function getCategoryWithProducts(
  { categoryRepository }: CategoryQueryDeps,
  slug: string,
  options: { limit?: number } = {},
) {
  return categoryRepository.findWithActiveProducts(slug, {
    limit: resolveCatalogLimit(options.limit, CATEGORY_PRODUCTS_LIMIT),
  });
}
