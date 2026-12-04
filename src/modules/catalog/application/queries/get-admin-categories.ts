import type { CategoryQueryDeps } from './category-deps';

/** Admin listing: includes all categories and is intentionally not cached. */
export async function getAdminCategories({ categoryRepository }: CategoryQueryDeps) {
  const categories = await categoryRepository.findAdminList();

  return { categories };
}

/** Category options for the admin filter dropdown. Not cached. */
export async function getAdminCategoryOptions({ categoryRepository }: CategoryQueryDeps) {
  return categoryRepository.findOptions();
}
