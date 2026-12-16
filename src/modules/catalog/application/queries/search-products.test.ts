import { describe, expect, it } from 'vitest';

import {
  SEARCH_DEFAULT_LIMIT,
  SEARCH_MAX_LIMIT,
  SEARCH_MAX_QUERY_LENGTH,
} from '@/modules/catalog/domain/search';

import { createInMemoryProductRepository, makeProduct } from '../testing/fakes';

import { searchProducts } from './search-products';

const setup = () =>
  createInMemoryProductRepository([
    makeProduct({ id: '1', name: 'Mouse Gamer RGB', slug: 'mouse-gamer-rgb' }),
    makeProduct({
      id: '2',
      name: 'Teclado Mecânico',
      slug: 'teclado-mecanico',
      description: 'Teclado com switches para jogos',
    }),
    makeProduct({
      id: '3',
      name: 'Mouse Sem Fio',
      slug: 'mouse-sem-fio',
      description: 'Ideal para escritório',
    }),
    makeProduct({
      id: '4',
      name: 'Mouse Óptico Antigo',
      slug: 'mouse-optico-antigo',
      isActive: false,
    }),
  ]);

describe('searchProducts', () => {
  it('returns an empty list for blank queries without hitting the repository', async () => {
    const { repository, products } = setup();
    let called = false;
    repository.searchActive = async () => {
      called = true;
      return [];
    };

    await expect(
      searchProducts({ productRepository: repository }, { query: '   ' }),
    ).resolves.toEqual([]);
    expect(called).toBe(false);
    expect(products.size).toBe(4);
  });

  it('matches product names case-insensitively and ignores inactive products', async () => {
    const { repository } = setup();

    const results = await searchProducts({ productRepository: repository }, { query: 'MOUSE' });

    expect(results.map((product) => product.slug)).toEqual(['mouse-gamer-rgb', 'mouse-sem-fio']);
  });

  it('matches keywords in the description', async () => {
    const { repository } = setup();

    const results = await searchProducts({ productRepository: repository }, { query: 'jogos' });

    expect(results.map((product) => product.slug)).toEqual(['teclado-mecanico']);
  });

  it('requires every term to match the name or description', async () => {
    const { repository } = setup();

    await expect(
      searchProducts({ productRepository: repository }, { query: 'mouse jogos' }),
    ).resolves.toEqual([]);

    const results = await searchProducts({ productRepository: repository }, { query: 'mouse fio' });

    expect(results.map((product) => product.slug)).toEqual(['mouse-sem-fio']);
  });

  it('collapses whitespace before searching', async () => {
    const { repository } = setup();

    const results = await searchProducts(
      { productRepository: repository },
      { query: '  mouse   gamer  ' },
    );

    expect(results.map((product) => product.slug)).toEqual(['mouse-gamer-rgb']);
  });

  it('respects the optional limit', async () => {
    const { repository } = setup();

    const results = await searchProducts(
      { productRepository: repository },
      { query: 'mouse', limit: 1 },
    );

    expect(results.map((product) => product.slug)).toEqual(['mouse-gamer-rgb']);
  });

  it('uses a default result limit and caps excessive limit values', async () => {
    const manyProducts = Array.from({ length: SEARCH_MAX_LIMIT + 10 }, (_, index) =>
      makeProduct({
        id: `mouse-${index}`,
        name: `Mouse ${index}`,
        slug: `mouse-${index}`,
      }),
    );
    const { repository } = createInMemoryProductRepository(manyProducts);

    const defaultResults = await searchProducts(
      { productRepository: repository },
      { query: 'mouse' },
    );
    const cappedResults = await searchProducts(
      { productRepository: repository },
      { query: 'mouse', limit: 999 },
    );

    expect(defaultResults).toHaveLength(SEARCH_DEFAULT_LIMIT);
    expect(cappedResults).toHaveLength(SEARCH_MAX_LIMIT);
  });

  it('normalizes and bounds the query before calling the repository', async () => {
    const { repository } = setup();
    let receivedQuery = '';
    let receivedLimit: number | undefined;

    repository.searchActive = async ({ query, limit }) => {
      receivedQuery = query;
      receivedLimit = limit;
      return [];
    };

    await searchProducts(
      { productRepository: repository },
      { query: `  ${'A'.repeat(SEARCH_MAX_QUERY_LENGTH + 20)}   ` },
    );

    expect(receivedQuery).toBe('a'.repeat(SEARCH_MAX_QUERY_LENGTH));
    expect(receivedQuery).toHaveLength(SEARCH_MAX_QUERY_LENGTH);
    expect(receivedLimit).toBe(SEARCH_DEFAULT_LIMIT);
  });
});
