import type { ProductQueryDeps } from './product-deps';

export async function getProductWithImages({ productRepository }: ProductQueryDeps, slug: string) {
  return productRepository.findBySlug(slug);
}
