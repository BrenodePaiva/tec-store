import { describe, expect, it, vi } from 'vitest';

import {
  createInMemoryCategoryRepository,
  createInMemoryImageStorage,
  makeCategory,
} from '../testing/fakes';
import { deleteCategory } from '../use-cases/delete-category';

const setup = (options: { imageUrl?: string | null; failDelete?: boolean } = {}) => {
  const category = makeCategory({ imageUrl: options.imageUrl ?? null });
  const { repository, categories, productCounts } = createInMemoryCategoryRepository([category]);
  const { storage, deleted } = createInMemoryImageStorage({ failDelete: options.failDelete });

  return {
    deps: { categoryRepository: repository, imageStorage: storage },
    categories,
    productCounts,
    deleted,
    category,
  };
};

describe('deleteCategory', () => {
  it('rejects a missing category', async () => {
    const { deps } = setup();

    await expect(deleteCategory(deps, 'missing')).rejects.toMatchObject({
      code: 'CATEGORY_NOT_FOUND',
    });
  });

  it('refuses to delete a category with products', async () => {
    const { deps, categories, productCounts, category } = setup();
    productCounts.set(category.id, 3);

    await expect(deleteCategory(deps, category.id)).rejects.toMatchObject({
      code: 'CATEGORY_HAS_PRODUCTS',
      message: expect.stringContaining('3 produto(s)'),
    });
    expect(categories.has(category.id)).toBe(true);
  });

  it('deletes the category and its managed image', async () => {
    const { deps, categories, deleted, category } = setup({
      imageUrl: 'https://cdn.test/category.webp',
    });

    const result = await deleteCategory(deps, category.id);

    expect(result.imageCleanup).toBe('deleted');
    expect(categories.has(category.id)).toBe(false);
    expect(deleted).toEqual(['https://cdn.test/category.webp']);
  });

  it('skips images that are not managed by the store', async () => {
    const { deps, deleted, category } = setup({
      imageUrl: 'https://legacy.example.com/category.png',
    });

    const result = await deleteCategory(deps, category.id);

    expect(result.imageCleanup).toBe('skipped');
    expect(deleted).toEqual([]);
  });

  it('skips cleanup when the category has no image', async () => {
    const { deps, category } = setup();

    const result = await deleteCategory(deps, category.id);

    expect(result.imageCleanup).toBe('skipped');
  });

  it('reports a failed cleanup without failing the deletion', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { deps, categories, category } = setup({
      imageUrl: 'https://cdn.test/category.webp',
      failDelete: true,
    });

    const result = await deleteCategory(deps, category.id);

    expect(result.imageCleanup).toBe('failed');
    expect(categories.has(category.id)).toBe(false);
    expect(consoleError).toHaveBeenCalled();

    consoleError.mockRestore();
  });
});
