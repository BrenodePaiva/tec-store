import type { ImageContentType } from '@/modules/catalog/domain/image';

import type { PresignedUpload } from '../ports/image-storage';

import type { ProductUseCaseDeps } from './create-product';

export type CreateProductUploadUrlInput = {
  contentType: ImageContentType;
  size: number;
};

export async function createProductUploadUrl(
  { imageStorage }: Pick<ProductUseCaseDeps, 'imageStorage'>,
  input: CreateProductUploadUrlInput,
): Promise<PresignedUpload> {
  return imageStorage.createPresignedUpload(input);
}
