import type { CategoryQueryDeps } from './category-deps';

export async function getCategoryBySlug({ categoryRepository }: CategoryQueryDeps, slug: string) {
  return categoryRepository.findBySlug(slug);
}
