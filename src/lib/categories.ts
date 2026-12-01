import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { toProductWithImages } from '@/lib/product';

export const getCategories = async () => {
  'use cache';
  cacheLife('hours');
  cacheTag('categories');
  return prisma.category.findMany({ orderBy: { name: 'asc' } });
};

export const getCategoryBySlug = async (slug: string) => {
  'use cache';
  cacheLife('hours');
  cacheTag('categories');
  return prisma.category.findUnique({ where: { slug } });
};

export const getCategoryWithProducts = async (slug: string) => {
  'use cache';
  cacheLife('hours');
  cacheTag('categories');
  const category = await prisma.category.findUnique({
    where: { slug },
    include: {
      products: {
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        include: { images: true },
      },
    },
  });

  if (!category) {
    return null;
  }

  // Convert `basePrice` (Decimal) inside the cached function so the return value
  // is serializable across the RSC/cache boundary.
  return { ...category, products: category.products.map(toProductWithImages) };
};

export type AdminCategory = Prisma.CategoryGetPayload<{
  include: { _count: { select: { products: true } } };
}>;

/** Admin listing: includes all categories (active and inactive) and is intentionally not cached. */
export const getAdminCategories = async (): Promise<{ categories: AdminCategory[] }> => {
  const categories = await prisma.category.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { products: true } },
    },
  });

  return { categories };
};

/** Category options for the admin filter dropdown. Not cached. */
export const getAdminCategoryOptions = async (): Promise<
  Array<{ id: string; name: string; slug: string }>
> => {
  return prisma.category.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true },
  });
};
