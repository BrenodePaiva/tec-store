import { cacheLife } from 'next/cache';

import { prisma } from '@/lib/prisma';
import { toProductWithImages } from '@/lib/product';

export const getCategories = async () => {
  'use cache';
  cacheLife('hours');
  return prisma.category.findMany({ orderBy: { name: 'asc' } });
};

export const getCategoryBySlug = async (slug: string) => {
  'use cache';
  cacheLife('hours');
  return prisma.category.findUnique({ where: { slug } });
};

export const getCategoryWithProducts = async (slug: string) => {
  'use cache';
  cacheLife('hours');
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
