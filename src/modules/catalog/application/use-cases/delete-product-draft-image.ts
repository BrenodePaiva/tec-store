import type { ProductUseCaseDeps } from './create-product';

/**
 * Deletes an image uploaded in the product form that was never persisted
 * (dialog cancelled, replaced or removed). Refuses URLs already referenced by a
 * product or category so a lost response can never remove a live image.
 */
export async function deleteProductDraftImage(
  { productRepository, categoryRepository, imageStorage }: ProductUseCaseDeps,
  publicUrl: string,
): Promise<boolean> {
  if (!imageStorage.isManagedUrl(publicUrl)) {
    return false;
  }

  if (await productRepository.isImageInUse(publicUrl)) {
    return false;
  }

  if (await categoryRepository.isImageInUse(publicUrl)) {
    return false;
  }

  try {
    return await imageStorage.delete(publicUrl);
  } catch (error) {
    console.error('[catalog] failed to delete draft product image', { publicUrl, error });

    return false;
  }
}
