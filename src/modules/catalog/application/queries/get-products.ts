import type { ProductQueryDeps } from './product-deps';

export async function getProducts({ productRepository }: ProductQueryDeps) {
  return productRepository.findAllActive();
}
