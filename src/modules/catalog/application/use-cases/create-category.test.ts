import { describe, expect, it } from 'vitest';

import { createInMemoryCategoryRepository, createInMemoryImageStorage } from '../testing/fakes';
import { createCategory } from '../use-cases/create-category';

const setup = () => {
  const { repository, categories } = createInMemoryCategoryRepository();
  const { storage, deleted } = createInMemoryImageStorage();

  return {
    deps: { categoryRepository: repository, imageStorage: storage },
    categories,
    deleted,
  };
};

describe('createCategory', () => {
  it('creates a category with nullable fields', async () => {
    const { deps, categories } = setup();

    const category = await createCategory(deps, { name: 'Áudio', slug: 'audio' });

    expect(category).toMatchObject({
      name: 'Áudio',
      slug: 'audio',
      description: null,
      imageUrl: null,
    });
    expect(categories.get(category.id)).toEqual(category);
  });

  it('accepts an image managed by the storage adapter', async () => {
    const { deps } = setup();

    const category = await createCategory(deps, {
      name: 'Áudio',
      slug: 'audio',
      imageUrl: 'https://cdn.test/audio.webp',
    });

    expect(category.imageUrl).toBe('https://cdn.test/audio.webp');
  });

  it('rejects an image that was not uploaded by the store', async () => {
    const { deps } = setup();

    await expect(
      createCategory(deps, {
        name: 'Áudio',
        slug: 'audio',
        imageUrl: 'https://example.com/audio.webp',
      }),
    ).rejects.toMatchObject({ code: 'IMAGE_NOT_MANAGED' });
  });

  it('rejects a duplicated slug', async () => {
    const { deps } = setup();
    await createCategory(deps, { name: 'Áudio', slug: 'audio' });

    await expect(
      createCategory(deps, { name: 'Outro áudio', slug: 'audio' }),
    ).rejects.toMatchObject({ code: 'SLUG_TAKEN' });
  });
});
