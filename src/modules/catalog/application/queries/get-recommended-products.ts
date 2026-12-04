import type { FindRecommendedProductsInput } from '../ports/product-repository';

import type { ProductQueryDeps } from './product-deps';

export async function getRecommendedProducts(
  { productRepository }: ProductQueryDeps,
  input: FindRecommendedProductsInput,
) {
  return productRepository.findRecommended(input);
}
