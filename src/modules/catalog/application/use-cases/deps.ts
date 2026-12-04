import type { CategoryRepository } from '@/modules/catalog/application/ports/category-repository';
import type { ImageStorage } from '@/modules/catalog/application/ports/image-storage';

export type CategoryUseCaseDeps = {
  categoryRepository: CategoryRepository;
  imageStorage: ImageStorage;
};
