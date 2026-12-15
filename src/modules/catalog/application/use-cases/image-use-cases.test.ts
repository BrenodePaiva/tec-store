import { describe, expect, it, vi } from 'vitest';

import {
  createInMemoryCategoryRepository,
  createInMemoryImageStorage,
  makeCategory,
} from '../testing/fakes';
import { createCategoryUploadUrl } from '../use-cases/create-category-upload-url';
import { deleteCategoryDraftImage } from '../use-cases/delete-category-draft-image';

describe('deleteCategoryDraftImage', () => {
  it('refuses URLs that are not managed by the store', async () => {
    const { repository } = createInMemoryCategoryRepository();
    const { storage, deleted } = createInMemoryImageStorage();

    const result = await deleteCategoryDraftImage(
      { categoryRepository: repository, imageStorage: storage },
      'https://example.com/image.png',
    );

    expect(result).toBe(false);
    expect(deleted).toEqual([]);
  });

  it('refuses images still referenced by a category', async () => {
    const { repository } = createInMemoryCategoryRepository([
      makeCategory({ imageUrl: 'https://cdn.test/live.webp' }),
    ]);
    const { storage, deleted } = createInMemoryImageStorage();

    const result = await deleteCategoryDraftImage(
      { categoryRepository: repository, imageStorage: storage },
      'https://cdn.test/live.webp',
    );

    expect(result).toBe(false);
    expect(deleted).toEqual([]);
  });

  it('deletes an orphan image', async () => {
    const { repository } = createInMemoryCategoryRepository();
    const { storage, deleted } = createInMemoryImageStorage();

    const result = await deleteCategoryDraftImage(
      { categoryRepository: repository, imageStorage: storage },
      'https://cdn.test/draft.webp',
    );

    expect(result).toBe(true);
    expect(deleted).toEqual(['https://cdn.test/draft.webp']);
  });

  it('returns false when storage fails', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { repository } = createInMemoryCategoryRepository();
    const { storage } = createInMemoryImageStorage({ failDelete: true });

    const result = await deleteCategoryDraftImage(
      { categoryRepository: repository, imageStorage: storage },
      'https://cdn.test/draft.webp',
    );

    expect(result).toBe(false);
    expect(consoleError).toHaveBeenCalled();

    consoleError.mockRestore();
  });
});

describe('createCategoryUploadUrl', () => {
  it('delegates the presigned upload to the storage adapter', async () => {
    const { storage } = createInMemoryImageStorage();

    const result = await createCategoryUploadUrl(
      { imageStorage: storage },
      { contentType: 'image/webp', size: 1024 },
    );

    expect(result).toEqual({
      uploadUrl: 'https://upload.test/presigned-post',
      fields: {
        key: 'uploads/image/webp',
        'Content-Type': 'image/webp',
        policy: 'signed-policy',
      },
      publicUrl: 'https://cdn.test/image/webp',
    });
  });
});
