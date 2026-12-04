import type { Prisma } from '@/generated/prisma/client';
import type { AdminProductFilters } from '@/modules/catalog/domain/filters';

export function buildAdminProductsWhere(filters: AdminProductFilters): Prisma.ProductWhereInput {
  const conditions: Prisma.ProductWhereInput[] = [];

  if (filters.q) {
    conditions.push({
      OR: [
        { name: { contains: filters.q, mode: 'insensitive' } },
        { slug: { contains: filters.q, mode: 'insensitive' } },
      ],
    });
  }

  if (filters.category) {
    conditions.push({ category: { slug: filters.category } });
  }

  if (filters.status) {
    conditions.push({ isActive: filters.status === 'active' });
  }

  if (filters.stock) {
    conditions.push(filters.stock === 'in' ? { stock: { gt: 0 } } : { stock: 0 });
  }

  if (conditions.length === 0) return {};

  return conditions.length === 1 ? conditions[0] : { AND: conditions };
}
