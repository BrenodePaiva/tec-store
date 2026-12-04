import type { ImageCleanup } from '@/modules/catalog/domain/image';

import type { CategoryRepository } from '../ports/category-repository';
import type { ImageStorage } from '../ports/image-storage';

/**
 * Removes an image after the database no longer references it. A failure can
 * never leave a category pointing to a deleted object because this runs only
 * after the DB change. Shared URLs are preserved.
 */
export async function cleanupCategoryImage(
  categoryRepository: CategoryRepository,
  imageStorage: ImageStorage,
  imageUrl: string | null,
): Promise<ImageCleanup> {
  if (!imageUrl || !imageStorage.isManagedUrl(imageUrl)) {
    return 'skipped';
  }

  if (await categoryRepository.isImageInUse(imageUrl)) {
    return 'skipped';
  }

  try {
    return (await imageStorage.delete(imageUrl)) ? 'deleted' : 'skipped';
  } catch (error) {
    console.error('[catalog] failed to delete category image from storage', { imageUrl, error });

    return 'failed';
  }
}
