import type { ImageCleanup } from '@/modules/catalog/domain/image';

import type { CategoryRepository } from '../ports/category-repository';
import type { ImageStorage } from '../ports/image-storage';
import type { ProductRepository } from '../ports/product-repository';

/**
 * Removes images after the database no longer references them. A failure can
 * never leave a product pointing to a deleted object because this runs only
 * after the DB change. Shared URLs are preserved.
 */
export async function cleanupProductImages(
  productRepository: ProductRepository,
  categoryRepository: CategoryRepository,
  imageStorage: ImageStorage,
  imageUrls: readonly string[],
): Promise<ImageCleanup> {
  let result: ImageCleanup = 'skipped';
  let failed = false;

  for (const imageUrl of new Set(imageUrls)) {
    if (!imageStorage.isManagedUrl(imageUrl)) {
      continue;
    }

    if (await productRepository.isImageInUse(imageUrl)) {
      continue;
    }

    if (await categoryRepository.isImageInUse(imageUrl)) {
      continue;
    }

    try {
      if (await imageStorage.delete(imageUrl)) {
        result = 'deleted';
      }
    } catch (error) {
      failed = true;
      console.error('[catalog] failed to delete product image from storage', { imageUrl, error });
    }
  }

  return failed ? 'failed' : result;
}
