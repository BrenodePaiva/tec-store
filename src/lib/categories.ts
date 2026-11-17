import { cacheLife } from 'next/cache';

import { prisma } from '@/lib/prisma';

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
  return prisma.category.findUnique({
    where: { slug },
    include: {
      products: {
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        include: { images: true },
      },
    },
  });
};
