import { describe, expect, it, vi } from 'vitest';

import {
  createInMemoryCategoryRepository,
  createInMemoryImageStorage,
  createInMemoryProductRepository,
  makeCategory,
  makeProduct,
} from '../testing/fakes';
import { deleteProduct } from '../use-cases/delete-product';

const IMAGE_URL = 'https://cdn.test/product.webp';

const setup = (options: { failDelete?: boolean; categoryImageUrl?: string } = {}) => {
  const product = makeProduct();
  const { repository: productRepository, products } = createInMemoryProductRepository([product]);
  const { repository: categoryRepository } = createInMemoryCategoryRepository([
    makeCategory({ id: 'category-1', imageUrl: options.categoryImageUrl ?? null }),
  ]);
  const { storage, deleted } = createInMemoryImageStorage(options);

  return {
    deps: { productRepository, categoryRepository, imageStorage: storage },
    products,
    deleted,
  };
};

describe('deleteProduct', () => {
  it('deletes the product and its managed images', async () => {
    const { deps, products, deleted } = setup();

    const result = await deleteProduct(deps, 'product-1');

    expect(result.imageCleanup).toBe('deleted');
    expect(products.has('product-1')).toBe(false);
    expect(deleted).toEqual([IMAGE_URL]);
  });

  it('rejects a missing product', async () => {
    const { deps } = setup();

    await expect(deleteProduct(deps, 'missing')).rejects.toMatchObject({
      code: 'PRODUCT_NOT_FOUND',
    });
  });

  it('keeps an image that is still referenced by another product', async () => {
    const { deps, deleted } = setup();
    await deps.productRepository.create({
      name: 'Mouse',
      slug: 'mouse',
      description: null,
      basePrice: makeProduct().basePrice,
      discountPercentage: 0,
      stock: 1,
      isActive: true,
      categoryId: 'category-1',
      images: [{ imageUrl: IMAGE_URL, alt: null, isPrimary: true }],
    });

    const result = await deleteProduct(deps, 'product-1');

    expect(result.imageCleanup).toBe('skipped');
    expect(deleted).toEqual([]);
  });

  it('keeps an image that is still referenced by a category', async () => {
    const { deps, deleted } = setup({ categoryImageUrl: IMAGE_URL });

    const result = await deleteProduct(deps, 'product-1');

    expect(result.imageCleanup).toBe('skipped');
    expect(deleted).toEqual([]);
  });

  it('skips images that are not managed by the store', async () => {
    const legacyUrl = 'https://legacy.example.com/image.png';
    const product = makeProduct({
      images: [{ id: 'image-1', imageUrl: legacyUrl, alt: null, isPrimary: true }],
    });
    const { repository: productRepository } = createInMemoryProductRepository([product]);
    const { repository: categoryRepository } = createInMemoryCategoryRepository([
      makeCategory({ id: 'category-1' }),
    ]);
    const { storage, deleted } = createInMemoryImageStorage();

    const result = await deleteProduct(
      { productRepository, categoryRepository, imageStorage: storage },
      'product-1',
    );

    expect(result.imageCleanup).toBe('skipped');
    expect(deleted).toEqual([]);
  });

  it('reports a failed cleanup without failing the deletion', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { deps, products } = setup({ failDelete: true });

    const result = await deleteProduct(deps, 'product-1');

    expect(result.imageCleanup).toBe('failed');
    expect(products.has('product-1')).toBe(false);
    expect(consoleError).toHaveBeenCalled();

    consoleError.mockRestore();
  });
});
