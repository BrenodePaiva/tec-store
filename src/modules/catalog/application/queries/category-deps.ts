import type { CategoryRepository } from '../ports/category-repository';

export type CategoryQueryDeps = {
  categoryRepository: CategoryRepository;
};
