import type { CategoryUseCaseDeps } from './deps';

/**
 * Deletes an image uploaded in the form that was never persisted (dialog
 * cancelled or replaced by another upload). Refuses URLs already referenced by
 * a category so a lost response can never remove a live image.
 */
export async function deleteCategoryDraftImage(
  { categoryRepository, imageStorage }: CategoryUseCaseDeps,
  publicUrl: string,
): Promise<boolean> {
  if (!imageStorage.isManagedUrl(publicUrl)) {
    return false;
  }

  if (await categoryRepository.isImageInUse(publicUrl)) {
    return false;
  }

  try {
    return await imageStorage.delete(publicUrl);
  } catch (error) {
    console.error('[catalog] failed to delete draft category image', { publicUrl, error });

    return false;
  }
}
