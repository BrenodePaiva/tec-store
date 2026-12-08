import { describe, expect, it, vi } from 'vitest';

import { resolveRange } from '../../domain/period';
import type { LowStockProduct, ProductSales } from '../../domain/types';
import type { AnalyticsRepository } from '../ports/analytics-repository';
import { createInMemoryAnalyticsRepository } from '../testing/fakes';

import { getProductPerformance } from './get-product-performance';

const NOW = new Date('2026-12-08T15:00:00.000Z');

const productSales: ProductSales[] = [
  {
    productId: 'a',
    name: 'Fone A',
    slug: 'fone-a',
    imageUrl: null,
    categoryName: 'Fones',
    units: 2,
    revenueCents: 20000,
    orders: 2,
  },
  {
    productId: 'b',
    name: 'Monitor B',
    slug: 'monitor-b',
    imageUrl: null,
    categoryName: 'Monitores',
    units: 1,
    revenueCents: 10000,
    orders: 1,
  },
];

const lowStock: LowStockProduct[] = [
  {
    id: 'a',
    name: 'Fone A',
    slug: 'fone-a',
    stock: 2,
    imageUrl: null,
  },
];

describe('getProductPerformance', () => {
  it('resolves the period and composes the product metrics', async () => {
    const getProductSales = vi
      .fn<AnalyticsRepository['getProductSales']>()
      .mockResolvedValue(productSales);
    const getLowStockProducts = vi
      .fn<AnalyticsRepository['getLowStockProducts']>()
      .mockResolvedValue(lowStock);

    const performance = await getProductPerformance(
      {
        analyticsRepository: createInMemoryAnalyticsRepository({
          getProductSales,
          getLowStockProducts,
        }),
      },
      { preset: '7d', now: NOW, topLimit: 1 },
    );

    const expected = resolveRange('7d', NOW);
    const received = getProductSales.mock.calls[0]?.[0];

    expect(received?.from).toEqual(expected.from);
    expect(received?.to).toEqual(expected.to);
    expect(getLowStockProducts).toHaveBeenCalledWith(5, 5);
    expect(performance.topProducts).toHaveLength(1);
    expect(performance.topProducts[0]?.name).toBe('Fone A');
    expect(performance.totalRevenueCents).toBe(30000);
    expect(performance.lowStock).toEqual(lowStock);
  });
});
