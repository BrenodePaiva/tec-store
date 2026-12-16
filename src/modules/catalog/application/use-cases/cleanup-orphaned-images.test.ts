import { describe, expect, it, vi } from 'vitest';

import {
  createInMemoryCategoryRepository,
  createInMemoryImageStorage,
  createInMemoryProductRepository,
  makeCategory,
  makeProduct,
} from '../testing/fakes';

import { cleanupOrphanedImages } from './cleanup-orphaned-images';

const NOW = new Date('2026-12-15T12:00:00.000Z');
const oldDate = new Date(NOW.getTime() - 25 * 60 * 60 * 1000);
const recentDate = new Date(NOW.getTime() - 2 * 60 * 60 * 1000);

function setup() {
  const { repository: productRepository } = createInMemoryProductRepository([
    makeProduct({
      images: [
        {
          id: 'image-1',
          imageUrl: 'https://cdn.test/uploads/product.webp',
          alt: null,
          isPrimary: true,
        },
      ],
    }),
  ]);
  const { repository: categoryRepository } = createInMemoryCategoryRepository([
    makeCategory({ imageUrl: 'https://cdn.test/uploads/category.webp' }),
  ]);
  const storage = createInMemoryImageStorage({
    objects: [
      { url: 'https://cdn.test/uploads/product.webp', lastModified: oldDate },
      { url: 'https://cdn.test/uploads/category.webp', lastModified: oldDate },
      { url: 'https://cdn.test/uploads/recent-orphan.webp', lastModified: recentDate },
      { url: 'https://cdn.test/uploads/old-orphan.webp', lastModified: oldDate },
    ],
  });

  return { productRepository, categoryRepository, ...storage };
}

describe('cleanupOrphanedImages', () => {
  it('deletes only old unreferenced objects', async () => {
    const { productRepository, categoryRepository, storage, deleted } = setup();

    const result = await cleanupOrphanedImages({
      productRepository,
      categoryRepository,
      imageStorage: storage,
      now: () => NOW,
    });

    expect(result).toEqual({
      scanned: 4,
      referenced: 2,
      keptRecent: 1,
      deleted: 1,
      failed: 0,
    });
    expect(deleted).toEqual(['https://cdn.test/uploads/old-orphan.webp']);
  });

  it('does not delete anything in dry-run mode', async () => {
    const { productRepository, categoryRepository, storage, deleted } = setup();

    const result = await cleanupOrphanedImages(
      { productRepository, categoryRepository, imageStorage: storage, now: () => NOW },
      { dryRun: true },
    );

    expect(result.deleted).toBe(1);
    expect(deleted).toEqual([]);
  });

  it('counts failures and continues deleting other orphans', async () => {
    const { productRepository, categoryRepository, storage } = setup();
    const failingStorage = {
      ...storage,
      async delete() {
        throw new Error('s3 unavailable');
      },
    };
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

    const result = await cleanupOrphanedImages({
      productRepository,
      categoryRepository,
      imageStorage: failingStorage,
      logger,
      now: () => NOW,
    });

    expect(result.failed).toBe(1);
    expect(logger.error).toHaveBeenCalledWith(
      '[catalog] failed to delete orphaned image',
      expect.objectContaining({ url: 'https://cdn.test/uploads/old-orphan.webp' }),
    );
  });
});
