import type { CategoryImageContentType } from '@/modules/catalog/domain/image';

import type { PresignedUpload } from '../ports/image-storage';

import type { CategoryUseCaseDeps } from './deps';

export type CreateCategoryUploadUrlInput = {
  contentType: CategoryImageContentType;
};

export async function createCategoryUploadUrl(
  { imageStorage }: Pick<CategoryUseCaseDeps, 'imageStorage'>,
  input: CreateCategoryUploadUrlInput,
): Promise<PresignedUpload> {
  return imageStorage.createPresignedUpload({ contentType: input.contentType });
}
