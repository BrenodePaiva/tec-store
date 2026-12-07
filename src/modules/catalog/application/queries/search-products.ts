import type { ProductQueryDeps } from './product-deps';

const MAX_TERMS = 5;
const MAX_QUERY_LENGTH = 120;

export async function searchProducts(
  { productRepository }: ProductQueryDeps,
  input: { query: string; limit?: number },
) {
  const normalized = input.query.trim().replace(/\s+/g, ' ').slice(0, MAX_QUERY_LENGTH);

  if (!normalized) {
    return [];
  }

  const terms = normalized.split(' ').slice(0, MAX_TERMS);

  return productRepository.searchActive({
    query: terms.join(' '),
    limit: input.limit,
  });
}
