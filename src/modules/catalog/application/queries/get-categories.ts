import type { CategoryQueryDeps } from './category-deps';

export async function getCategories({ categoryRepository }: CategoryQueryDeps) {
  return categoryRepository.findAll();
}
