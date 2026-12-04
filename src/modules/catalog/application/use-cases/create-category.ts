import type { Category } from '@/modules/catalog/domain/category';
import { DomainError } from '@/shared/domain/errors';

import type { CategoryUseCaseDeps } from './deps';

export type CreateCategoryInput = {
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
};

export async function createCategory(
  { categoryRepository, imageStorage }: CategoryUseCaseDeps,
  input: CreateCategoryInput,
): Promise<Category> {
  const imageUrl = input.imageUrl ?? null;

  if (imageUrl && !imageStorage.isManagedUrl(imageUrl)) {
    throw new DomainError('IMAGE_NOT_MANAGED', 'A imagem precisa ter sido enviada pela loja.');
  }

  if (await categoryRepository.existsBySlug(input.slug)) {
    throw new DomainError('SLUG_TAKEN', 'Já existe uma categoria com este slug.');
  }

  return categoryRepository.create({
    name: input.name,
    slug: input.slug,
    description: input.description ?? null,
    imageUrl,
  });
}
