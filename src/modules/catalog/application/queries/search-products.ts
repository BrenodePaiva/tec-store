import {
  buildProductSearchTerms,
  normalizeProductSearchQuery,
  resolveProductSearchLimit,
} from '@/modules/catalog/domain/search';

import type { ProductQueryDeps } from './product-deps';

export async function searchProducts(
  { productRepository }: ProductQueryDeps,
  input: { query: string; limit?: number },
) {
  const normalized = normalizeProductSearchQuery(input.query);

  if (!normalized) {
    return [];
  }

  const terms = buildProductSearchTerms(normalized);

  return productRepository.searchActive({
    query: terms.join(' '),
    limit: resolveProductSearchLimit(input.limit),
  });
}
