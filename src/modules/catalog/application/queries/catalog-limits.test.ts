import { describe, expect, it } from 'vitest';

import {
  CATEGORY_PRODUCTS_LIMIT,
  DEFAULT_CATALOG_PRODUCTS_LIMIT,
  HOME_CATALOG_PRODUCTS_LIMIT,
  OFFERS_PRODUCTS_LIMIT,
  STATIC_PRODUCT_PARAMS_LIMIT,
} from '@/modules/catalog/domain/limits';

import {
  createInMemoryCategoryRepository,
  createInMemoryProductRepository,
  makeCategory,
  makeProduct,
} from '../testing/fakes';

import { getCategoryWithProducts } from './get-category-with-products';
import { getDiscountedProducts } from './get-discounted-products';
import { getProducts } from './get-products';

const makeProducts = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    makeProduct({
      id: `product-${index}`,
      slug: `product-${index}`,
      name: `Product ${index}`,
      discountPercentage: index % 2 === 0 ? 10 : 0,
    }),
  );

describe('storefront catalog caps', () => {
  it('caps the catalog query at the configured limit by default', async () => {
    const { repository } = createInMemoryProductRepository(
      makeProducts(DEFAULT_CATALOG_PRODUCTS_LIMIT + 5),
    );

    const products = await getProducts({ productRepository: repository });

    expect(products).toHaveLength(DEFAULT_CATALOG_PRODUCTS_LIMIT);
  });

  it('keeps small catalogs intact and applies explicit limits', async () => {
    const smallCatalog = createInMemoryProductRepository(makeProducts(3));
    const largeCatalog = createInMemoryProductRepository(makeProducts(80));

    await expect(
      getProducts(
        { productRepository: smallCatalog.repository },
        { limit: STATIC_PRODUCT_PARAMS_LIMIT },
      ),
    ).resolves.toHaveLength(3);
    await expect(
      getProducts(
        { productRepository: largeCatalog.repository },
        { limit: STATIC_PRODUCT_PARAMS_LIMIT },
      ),
    ).resolves.toHaveLength(STATIC_PRODUCT_PARAMS_LIMIT);
    await expect(
      getProducts(
        { productRepository: largeCatalog.repository },
        { limit: HOME_CATALOG_PRODUCTS_LIMIT },
      ),
    ).resolves.toHaveLength(HOME_CATALOG_PRODUCTS_LIMIT);
  });

  it('caps offers and category listings', async () => {
    const { repository: productRepository } = createInMemoryProductRepository(
      makeProducts(OFFERS_PRODUCTS_LIMIT + 10),
    );
    const offers = await getDiscountedProducts({ productRepository });

    expect(offers.length).toBeLessThanOrEqual(OFFERS_PRODUCTS_LIMIT);

    const { repository: categoryRepository } = createInMemoryCategoryRepository([
      makeCategory({ id: 'category-1', slug: 'perifericos' }),
    ]);
    let receivedLimit: number | undefined;
    categoryRepository.findWithActiveProducts = async (slug, options) => {
      receivedLimit = options?.limit;
      return slug === 'perifericos' ? { ...makeCategory(), products: [] } : null;
    };

    await getCategoryWithProducts({ categoryRepository }, 'perifericos');

    expect(receivedLimit).toBe(CATEGORY_PRODUCTS_LIMIT);
  });
});
