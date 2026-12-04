import type { ImageCleanup } from '@/modules/catalog/domain/image';
import { DomainError } from '@/shared/domain/errors';

import { cleanupCategoryImage } from './cleanup-category-image';
import type { CategoryUseCaseDeps } from './deps';

export type DeleteCategoryResult = {
  imageCleanup: ImageCleanup;
};

export async function deleteCategory(
  { categoryRepository, imageStorage }: CategoryUseCaseDeps,
  id: string,
): Promise<DeleteCategoryResult> {
  const category = await categoryRepository.findById(id);

  if (!category) {
    throw new DomainError(
      'CATEGORY_NOT_FOUND',
      'Categoria não encontrada. Atualize a página e tente novamente.',
    );
  }

  const productCount = await categoryRepository.countProducts(category.id);

  if (productCount > 0) {
    throw new DomainError(
      'CATEGORY_HAS_PRODUCTS',
      `Esta categoria possui ${productCount} produto(s) vinculado(s). Remova ou mova os produtos antes de excluir.`,
    );
  }

  await categoryRepository.delete(category.id);

  const imageCleanup = await cleanupCategoryImage(
    categoryRepository,
    imageStorage,
    category.imageUrl,
  );

  return { imageCleanup };
}
