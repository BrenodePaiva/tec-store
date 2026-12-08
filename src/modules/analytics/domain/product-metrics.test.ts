import { describe, expect, it } from 'vitest';

import { buildProductPerformance } from './product-metrics';
import type { LowStockProduct, ProductSales } from './types';

const sale = (overrides: Partial<ProductSales> = {}): ProductSales => ({
  productId: 'product-1',
  name: 'Produto',
  slug: 'produto',
  imageUrl: null,
  categoryName: 'Fones',
  units: 1,
  revenueCents: 1000,
  orders: 1,
  ...overrides,
});

const lowStock = (overrides: Partial<LowStockProduct> = {}): LowStockProduct => ({
  id: 'product-1',
  name: 'Produto',
  slug: 'produto',
  stock: 3,
  imageUrl: null,
  ...overrides,
});

describe('buildProductPerformance', () => {
  it('ranks the top products by net revenue and computes their share', () => {
    const performance = buildProductPerformance(
      [
        sale({ productId: 'a', name: 'A', revenueCents: 3000, units: 3 }),
        sale({ productId: 'b', name: 'B', revenueCents: 5000, units: 2 }),
        sale({ productId: 'c', name: 'C', revenueCents: 2000, units: 1 }),
      ],
      [],
      2,
    );

    expect(performance.totalRevenueCents).toBe(10000);
    expect(performance.topProducts.map((product) => product.name)).toEqual(['B', 'A']);
    expect(performance.topProducts[0]?.share).toBeCloseTo(0.5);
    expect(performance.topProducts[1]?.share).toBeCloseTo(0.3);
  });

  it('aggregates category revenue and buckets removed products', () => {
    const performance = buildProductPerformance(
      [
        sale({ categoryName: 'Fones', revenueCents: 4000, units: 4 }),
        sale({ categoryName: 'Fones', revenueCents: 2000, units: 2 }),
        sale({ categoryName: 'Monitores', revenueCents: 3000, units: 1 }),
        sale({ productId: null, categoryName: null, name: 'Removido', revenueCents: 1000 }),
      ],
      [],
    );

    expect(performance.categoryRevenue).toEqual([
      { name: 'Fones', units: 6, revenueCents: 6000, share: 0.6 },
      { name: 'Monitores', units: 1, revenueCents: 3000, share: 0.3 },
      { name: 'Sem categoria', units: 1, revenueCents: 1000, share: 0.1 },
    ]);
  });

  it('keeps fully refunded products out of the ranking and returns a null share at zero', () => {
    const performance = buildProductPerformance(
      [
        sale({ productId: 'a', name: 'A', revenueCents: 1000 }),
        sale({ productId: 'b', name: 'B', revenueCents: -1000 }),
      ],
      [],
    );

    expect(performance.totalRevenueCents).toBe(0);
    expect(performance.topProducts).toHaveLength(1);
    expect(performance.topProducts[0]?.share).toBeNull();
    expect(performance.categoryRevenue).toHaveLength(0);
  });

  it('sorts low stock products by the smallest stock first', () => {
    const performance = buildProductPerformance(
      [sale()],
      [lowStock({ id: 'b', name: 'B', stock: 4 }), lowStock({ id: 'a', name: 'A', stock: 1 })],
    );

    expect(performance.lowStock.map((product) => product.id)).toEqual(['a', 'b']);
  });
});
