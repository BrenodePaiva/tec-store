import type { Category } from '@/modules/catalog/domain/category';
import type { ImageCleanup } from '@/modules/catalog/domain/image';
import { DomainError } from '@/shared/domain/errors';

import { cleanupCategoryImage } from './cleanup-category-image';
import type { CategoryUseCaseDeps } from './deps';

export type UpdateCategoryInput = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
};

export type UpdateCategoryResult = {
  category: Category;
  imageCleanup: ImageCleanup;
  slugChanged: boolean;
};

export async function updateCategory(
  { categoryRepository, imageStorage }: CategoryUseCaseDeps,
  input: UpdateCategoryInput,
): Promise<UpdateCategoryResult> {
  const current = await categoryRepository.findById(input.id);

  if (!current) {
    throw new DomainError(
      'CATEGORY_NOT_FOUND',
      'Categoria não encontrada. Atualize a página e tente novamente.',
    );
  }

  const imageUrl = input.imageUrl ?? null;

  // Images uploaded before the storage existed (e.g. seeded categories) may
  // point elsewhere. Only validate the URL when the user actually changes it.
  if (imageUrl && imageUrl !== current.imageUrl && !imageStorage.isManagedUrl(imageUrl)) {
    throw new DomainError('IMAGE_NOT_MANAGED', 'A imagem precisa ter sido enviada pela loja.');
  }

  const categoryWithSlug = await categoryRepository.findBySlug(input.slug);

  if (categoryWithSlug && categoryWithSlug.id !== current.id) {
    throw new DomainError('SLUG_TAKEN', 'Já existe uma categoria com este slug.');
  }

  const category = await categoryRepository.update(current.id, {
    name: input.name,
    slug: input.slug,
    description: input.description ?? null,
    imageUrl,
  });

  const imageCleanup =
    current.imageUrl && current.imageUrl !== category.imageUrl
      ? await cleanupCategoryImage(categoryRepository, imageStorage, current.imageUrl)
      : 'skipped';

  return {
    category,
    imageCleanup,
    slugChanged: current.slug !== category.slug,
  };
}
