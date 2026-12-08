import type {
  CategoryRevenue,
  LowStockProduct,
  ProductPerformance,
  ProductSales,
  TopProduct,
} from './types';

const UNCATEGORIZED = 'Sem categoria';

const shareOf = (value: number, total: number): number | null => (total > 0 ? value / total : null);

const compareProducts = (a: ProductSales, b: ProductSales): number =>
  b.revenueCents - a.revenueCents || b.units - a.units || a.name.localeCompare(b.name, 'pt-BR');

/**
 * Turns the raw per-product aggregates into the dashboard view model. Products
 * with zero or negative net revenue (fully refunded, for example) are left out
 * of the ranking, but still count in the period total.
 */
export function buildProductPerformance(
  sales: readonly ProductSales[],
  lowStock: readonly LowStockProduct[],
  limit = 5,
): ProductPerformance {
  const totalRevenueCents = sales.reduce((total, sale) => total + sale.revenueCents, 0);

  const topProducts: TopProduct[] = [...sales]
    .filter((sale) => sale.revenueCents > 0)
    .sort(compareProducts)
    .slice(0, limit)
    .map((sale) => ({
      ...sale,
      share: shareOf(sale.revenueCents, totalRevenueCents),
    }));

  const byCategory = new Map<string, { units: number; revenueCents: number }>();

  for (const sale of sales) {
    const name = sale.categoryName ?? UNCATEGORIZED;
    const current = byCategory.get(name) ?? { units: 0, revenueCents: 0 };

    current.units += sale.units;
    current.revenueCents += sale.revenueCents;
    byCategory.set(name, current);
  }

  const categoryRevenue: CategoryRevenue[] = [...byCategory.entries()]
    .filter(([, value]) => value.revenueCents > 0)
    .map(([name, value]) => ({
      name,
      units: value.units,
      revenueCents: value.revenueCents,
      share: shareOf(value.revenueCents, totalRevenueCents),
    }))
    .sort((a, b) => b.revenueCents - a.revenueCents || a.name.localeCompare(b.name, 'pt-BR'));

  return {
    topProducts,
    categoryRevenue,
    lowStock: [...lowStock].sort(
      (a, b) => a.stock - b.stock || a.name.localeCompare(b.name, 'pt-BR'),
    ),
    totalRevenueCents,
  };
}
