import { describe, expect, it, vi } from 'vitest';

import {
  createInMemoryCategoryRepository,
  createInMemoryImageStorage,
  makeCategory,
} from '../testing/fakes';
import { updateCategory } from '../use-cases/update-category';

const setup = (options: { failDelete?: boolean } = {}) => {
  const category = makeCategory();
  const { repository, categories } = createInMemoryCategoryRepository([category]);
  const { storage, deleted } = createInMemoryImageStorage(options);

  return {
    deps: { categoryRepository: repository, imageStorage: storage },
    categories,
    deleted,
  };
};

describe('updateCategory', () => {
  it('updates the category and reports a slug change', async () => {
    const { deps } = setup();

    const result = await updateCategory(deps, {
      id: 'category-1',
      name: 'Periféricos e acessórios',
      slug: 'perifericos-acessorios',
    });

    expect(result.category).toMatchObject({
      name: 'Periféricos e acessórios',
      slug: 'perifericos-acessorios',
    });
    expect(result.slugChanged).toBe(true);
    expect(result.imageCleanup).toBe('skipped');
  });

  it('allows keeping the same slug for the same category', async () => {
    const { deps } = setup();

    const result = await updateCategory(deps, {
      id: 'category-1',
      name: 'Periféricos',
      slug: 'perifericos',
    });

    expect(result.slugChanged).toBe(false);
  });

  it('rejects a slug used by another category', async () => {
    const { deps } = setup();
    await deps.categoryRepository.create({
      name: 'Áudio',
      slug: 'audio',
      description: null,
      imageUrl: null,
    });

    await expect(
      updateCategory(deps, { id: 'category-1', name: 'Periféricos', slug: 'audio' }),
    ).rejects.toMatchObject({ code: 'SLUG_TAKEN' });
  });

  it('rejects a missing category', async () => {
    const { deps } = setup();

    await expect(
      updateCategory(deps, { id: 'missing', name: 'Periféricos', slug: 'perifericos' }),
    ).rejects.toMatchObject({ code: 'CATEGORY_NOT_FOUND' });
  });

  it('deletes the previous image after changing it', async () => {
    const category = makeCategory({ imageUrl: 'https://cdn.test/old.webp' });
    const { repository } = createInMemoryCategoryRepository([category]);
    const { storage, deleted } = createInMemoryImageStorage();
    const deps = { categoryRepository: repository, imageStorage: storage };

    const result = await updateCategory(deps, {
      id: category.id,
      name: category.name,
      slug: category.slug,
      imageUrl: 'https://cdn.test/new.webp',
    });

    expect(result.imageCleanup).toBe('deleted');
    expect(deleted).toEqual(['https://cdn.test/old.webp']);
  });

  it('keeps an image that is still referenced by another category', async () => {
    const category = makeCategory({ imageUrl: 'https://cdn.test/shared.webp' });
    const { repository } = createInMemoryCategoryRepository([
      category,
      makeCategory({ id: 'category-2', slug: 'outra', imageUrl: 'https://cdn.test/shared.webp' }),
    ]);
    const { storage, deleted } = createInMemoryImageStorage();
    const deps = { categoryRepository: repository, imageStorage: storage };

    const result = await updateCategory(deps, {
      id: category.id,
      name: category.name,
      slug: category.slug,
      imageUrl: 'https://cdn.test/new.webp',
    });

    expect(result.imageCleanup).toBe('skipped');
    expect(deleted).toEqual([]);
  });

  it('keeps a legacy image URL when it is not changed', async () => {
    const category = makeCategory({ imageUrl: 'https://legacy.example.com/image.png' });
    const { repository } = createInMemoryCategoryRepository([category]);
    const { storage } = createInMemoryImageStorage();
    const deps = { categoryRepository: repository, imageStorage: storage };

    const result = await updateCategory(deps, {
      id: category.id,
      name: 'Novo nome',
      slug: category.slug,
      imageUrl: category.imageUrl,
    });

    expect(result.category.imageUrl).toBe('https://legacy.example.com/image.png');
  });

  it('rejects a new image that was not uploaded by the store', async () => {
    const { deps } = setup();

    await expect(
      updateCategory(deps, {
        id: 'category-1',
        name: 'Periféricos',
        slug: 'perifericos',
        imageUrl: 'https://example.com/image.png',
      }),
    ).rejects.toMatchObject({ code: 'IMAGE_NOT_MANAGED' });
  });

  it('reports a failed cleanup without failing the update', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const category = makeCategory({ imageUrl: 'https://cdn.test/old.webp' });
    const { repository } = createInMemoryCategoryRepository([category]);
    const { storage } = createInMemoryImageStorage({ failDelete: true });
    const deps = { categoryRepository: repository, imageStorage: storage };

    const result = await updateCategory(deps, {
      id: category.id,
      name: category.name,
      slug: category.slug,
      imageUrl: 'https://cdn.test/new.webp',
    });

    expect(result.imageCleanup).toBe('failed');
    expect(consoleError).toHaveBeenCalled();

    consoleError.mockRestore();
  });
});
