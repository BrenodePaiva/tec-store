import { describe, expect, it, vi } from 'vitest';

import { money } from '@/shared/domain/money';

import {
  createInMemoryCategoryRepository,
  createInMemoryImageStorage,
  createInMemoryProductRepository,
  makeCategory,
  makeProduct,
} from '../testing/fakes';
import { updateProduct } from '../use-cases/update-product';

const IMAGE_URL = 'https://cdn.test/product.webp';
const NEW_IMAGE_URL = 'https://cdn.test/new-product.webp';

const setup = (options: { failDelete?: boolean } = {}) => {
  const product = makeProduct();
  const { repository: productRepository, products } = createInMemoryProductRepository([product]);
  const { repository: categoryRepository } = createInMemoryCategoryRepository([
    makeCategory({ id: 'category-1' }),
  ]);
  const { storage, deleted } = createInMemoryImageStorage(options);

  return {
    deps: { productRepository, categoryRepository, imageStorage: storage },
    products,
    deleted,
  };
};

const baseInput = {
  id: 'product-1',
  name: 'Teclado Mecânico RGB',
  slug: 'teclado-mecanico-rgb',
  description: 'Teclado com iluminação RGB.',
  basePrice: money(24990),
  discountPercentage: 15,
  stock: 8,
  isActive: false,
  categoryId: 'category-1',
  images: [{ imageUrl: IMAGE_URL, alt: null, isPrimary: true }],
};

describe('updateProduct', () => {
  it('updates the product and reports a slug change', async () => {
    const { deps } = setup();

    const result = await updateProduct(deps, baseInput);

    expect(result.product).toMatchObject({
      id: 'product-1',
      name: 'Teclado Mecânico RGB',
      slug: 'teclado-mecanico-rgb',
      basePrice: money(24990),
      discountPercentage: 15,
      stock: 8,
      isActive: false,
      images: [{ imageUrl: IMAGE_URL, alt: 'Teclado Mecânico RGB', isPrimary: true }],
    });
    expect(result.slugChanged).toBe(true);
    expect(result.imageCleanup).toBe('skipped');
  });

  it('allows keeping the same slug for the same product', async () => {
    const { deps } = setup();

    const result = await updateProduct(deps, {
      ...baseInput,
      slug: 'teclado-mecanico',
    });

    expect(result.slugChanged).toBe(false);
  });

  it('rejects a slug used by another product', async () => {
    const { deps } = setup();
    await deps.productRepository.create({
      name: 'Mouse',
      slug: 'mouse',
      description: null,
      basePrice: money(9990),
      discountPercentage: 0,
      stock: 1,
      isActive: true,
      categoryId: 'category-1',
      images: [{ imageUrl: 'https://cdn.test/mouse.webp', alt: null, isPrimary: true }],
    });

    await expect(updateProduct(deps, { ...baseInput, slug: 'mouse' })).rejects.toMatchObject({
      code: 'SLUG_TAKEN',
    });
  });

  it('rejects a missing product', async () => {
    const { deps } = setup();

    await expect(updateProduct(deps, { ...baseInput, id: 'missing' })).rejects.toMatchObject({
      code: 'PRODUCT_NOT_FOUND',
    });
  });

  it('rejects a category that does not exist', async () => {
    const { deps } = setup();

    await expect(
      updateProduct(deps, { ...baseInput, categoryId: 'missing-category' }),
    ).rejects.toMatchObject({ code: 'CATEGORY_NOT_FOUND' });
  });

  it('requires at least one image', async () => {
    const { deps } = setup();

    await expect(updateProduct(deps, { ...baseInput, images: [] })).rejects.toMatchObject({
      code: 'INVALID_PRODUCT_DATA',
    });
  });

  it('requires exactly one primary image', async () => {
    const { deps } = setup();

    await expect(
      updateProduct(deps, {
        ...baseInput,
        images: [
          { imageUrl: IMAGE_URL, alt: null, isPrimary: true },
          { imageUrl: NEW_IMAGE_URL, alt: null, isPrimary: true },
        ],
      }),
    ).rejects.toMatchObject({ code: 'INVALID_PRODUCT_DATA' });
  });

  it('deletes images that were removed from the gallery', async () => {
    const { deps, deleted } = setup();

    const result = await updateProduct(deps, {
      ...baseInput,
      images: [{ imageUrl: NEW_IMAGE_URL, alt: null, isPrimary: true }],
    });

    expect(result.imageCleanup).toBe('deleted');
    expect(deleted).toEqual([IMAGE_URL]);
  });

  it('keeps an image that is still referenced by another product', async () => {
    const { deps, deleted } = setup();
    await deps.productRepository.create({
      name: 'Mouse',
      slug: 'mouse',
      description: null,
      basePrice: money(9990),
      discountPercentage: 0,
      stock: 1,
      isActive: true,
      categoryId: 'category-1',
      images: [{ imageUrl: IMAGE_URL, alt: null, isPrimary: true }],
    });

    const result = await updateProduct(deps, {
      ...baseInput,
      images: [{ imageUrl: NEW_IMAGE_URL, alt: null, isPrimary: true }],
    });

    expect(result.imageCleanup).toBe('skipped');
    expect(deleted).toEqual([]);
  });

  it('keeps a legacy image URL when it is not changed', async () => {
    const legacyUrl = 'https://legacy.example.com/image.png';
    const product = makeProduct({
      images: [{ id: 'image-1', imageUrl: legacyUrl, alt: null, isPrimary: true }],
    });
    const { repository: productRepository } = createInMemoryProductRepository([product]);
    const { repository: categoryRepository } = createInMemoryCategoryRepository([
      makeCategory({ id: 'category-1' }),
    ]);
    const { storage } = createInMemoryImageStorage();
    const deps = { productRepository, categoryRepository, imageStorage: storage };

    const result = await updateProduct(deps, {
      ...baseInput,
      images: [{ imageUrl: legacyUrl, alt: null, isPrimary: true }],
    });

    expect(result.product.images[0]?.imageUrl).toBe(legacyUrl);
    expect(result.imageCleanup).toBe('skipped');
  });

  it('rejects a new image that was not uploaded by the store', async () => {
    const { deps } = setup();

    await expect(
      updateProduct(deps, {
        ...baseInput,
        images: [{ imageUrl: 'https://example.com/image.png', alt: null, isPrimary: true }],
      }),
    ).rejects.toMatchObject({ code: 'IMAGE_NOT_MANAGED' });
  });

  it('reports a failed cleanup without failing the update', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { deps } = setup({ failDelete: true });

    const result = await updateProduct(deps, {
      ...baseInput,
      images: [{ imageUrl: NEW_IMAGE_URL, alt: null, isPrimary: true }],
    });

    expect(result.product.images[0]?.imageUrl).toBe(NEW_IMAGE_URL);
    expect(result.imageCleanup).toBe('failed');
    expect(consoleError).toHaveBeenCalled();

    consoleError.mockRestore();
  });
});
