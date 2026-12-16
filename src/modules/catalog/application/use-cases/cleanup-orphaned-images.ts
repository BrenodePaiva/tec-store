import { silentLogger, type Logger } from '@/shared/ports/logger';

import type { CategoryRepository } from '../ports/category-repository';
import type { ImageStorage } from '../ports/image-storage';
import type { ProductRepository } from '../ports/product-repository';

export const ORPHAN_IMAGE_MIN_AGE_HOURS = 24;

export type CleanupOrphanedImagesDeps = {
  productRepository: Pick<ProductRepository, 'listAllImageUrls'>;
  categoryRepository: Pick<CategoryRepository, 'listAllImageUrls'>;
  imageStorage: ImageStorage;
  logger?: Logger;
  now?: () => Date;
  minAgeHours?: number;
};

export type CleanupOrphanedImagesResult = {
  scanned: number;
  referenced: number;
  keptRecent: number;
  deleted: number;
  failed: number;
};

/**
 * Removes objects under the uploads prefix that are older than the grace
 * period and no longer referenced by any product or category image.
 */
export async function cleanupOrphanedImages(
  deps: CleanupOrphanedImagesDeps,
  options: { dryRun?: boolean; now?: Date } = {},
): Promise<CleanupOrphanedImagesResult> {
  const logger = deps.logger ?? silentLogger;
  const now = options.now ?? deps.now?.() ?? new Date();
  const minAgeHours = deps.minAgeHours ?? ORPHAN_IMAGE_MIN_AGE_HOURS;
  const cutoff = now.getTime() - minAgeHours * 60 * 60 * 1000;

  const [productUrls, categoryUrls, objects] = await Promise.all([
    deps.productRepository.listAllImageUrls(),
    deps.categoryRepository.listAllImageUrls(),
    deps.imageStorage.listManagedObjects(),
  ]);
  const referenced = new Set([...productUrls, ...categoryUrls]);

  const result: CleanupOrphanedImagesResult = {
    scanned: objects.length,
    referenced: 0,
    keptRecent: 0,
    deleted: 0,
    failed: 0,
  };

  for (const object of objects) {
    if (referenced.has(object.url)) {
      result.referenced += 1;
      continue;
    }

    if (object.lastModified.getTime() >= cutoff) {
      result.keptRecent += 1;
      continue;
    }

    if (options.dryRun) {
      result.deleted += 1;
      continue;
    }

    try {
      const deleted = await deps.imageStorage.delete(object.url);

      if (deleted) result.deleted += 1;
    } catch (error) {
      result.failed += 1;
      logger.error('[catalog] failed to delete orphaned image', {
        key: object.key,
        url: object.url,
        error,
      });
    }
  }

  return result;
}
