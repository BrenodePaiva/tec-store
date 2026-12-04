import type { ProductQueryDeps } from './product-deps';

export async function getDiscountedProducts(
  { productRepository }: ProductQueryDeps,
  options: { limit?: number } = {},
) {
  return productRepository.findDiscounted({ limit: options.limit });
}
