import { describe, expect, it } from 'vitest';

import { money } from '@/shared/domain/money';

import {
  createInMemoryCategoryRepository,
  createInMemoryImageStorage,
  createInMemoryProductRepository,
  makeCategory,
} from '../testing/fakes';
import { createProduct } from '../use-cases/create-product';

const IMAGE_URL = 'https://cdn.test/product.webp';

const setup = () => {
  const { repository: productRepository, products } = createInMemoryProductRepository();
  const { repository: categoryRepository } = createInMemoryCategoryRepository([
    makeCategory({ id: 'category-1' }),
  ]);
  const { storage } = createInMemoryImageStorage();

  return {
    deps: { productRepository, categoryRepository, imageStorage: storage },
    products,
  };
};

const baseInput = {
  name: 'Teclado Mecânico',
  slug: 'teclado-mecanico',
  description: null,
  basePrice: money(19990),
  discountPercentage: 10,
  stock: 5,
  isActive: true,
  categoryId: 'category-1',
  images: [{ imageUrl: IMAGE_URL, alt: null, isPrimary: true }],
};

describe('createProduct', () => {
  it('creates a product with its gallery', async () => {
    const { deps, products } = setup();

    const product = await createProduct(deps, baseInput);

    expect(product).toMatchObject({
      name: 'Teclado Mecânico',
      slug: 'teclado-mecanico',
      basePrice: money(19990),
      categoryId: 'category-1',
      images: [{ imageUrl: IMAGE_URL, alt: 'Teclado Mecânico', isPrimary: true }],
    });
    expect(products.get(product.id)).toEqual(product);
  });

  it('rejects a duplicated slug', async () => {
    const { deps } = setup();
    await createProduct(deps, baseInput);

    await expect(createProduct(deps, baseInput)).rejects.toMatchObject({ code: 'SLUG_TAKEN' });
  });

  it('rejects a category that does not exist', async () => {
    const { deps } = setup();

    await expect(
      createProduct(deps, { ...baseInput, categoryId: 'missing-category' }),
    ).rejects.toMatchObject({ code: 'CATEGORY_NOT_FOUND' });
  });

  it('rejects an image that was not uploaded by the store', async () => {
    const { deps } = setup();

    await expect(
      createProduct(deps, {
        ...baseInput,
        images: [{ imageUrl: 'https://example.com/product.webp', alt: null, isPrimary: true }],
      }),
    ).rejects.toMatchObject({ code: 'IMAGE_NOT_MANAGED' });
  });

  it('requires at least one image', async () => {
    const { deps } = setup();

    await expect(createProduct(deps, { ...baseInput, images: [] })).rejects.toMatchObject({
      code: 'INVALID_PRODUCT_DATA',
    });
  });

  it('requires exactly one primary image', async () => {
    const { deps } = setup();

    await expect(
      createProduct(deps, {
        ...baseInput,
        images: [
          { imageUrl: IMAGE_URL, alt: null, isPrimary: true },
          { imageUrl: 'https://cdn.test/second.webp', alt: null, isPrimary: true },
        ],
      }),
    ).rejects.toMatchObject({ code: 'INVALID_PRODUCT_DATA' });
  });
});
