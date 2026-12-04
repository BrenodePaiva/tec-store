import type { CategoryQueryDeps } from './category-deps';

export async function getCategoryWithProducts(
  { categoryRepository }: CategoryQueryDeps,
  slug: string,
) {
  return categoryRepository.findWithActiveProducts(slug);
}
