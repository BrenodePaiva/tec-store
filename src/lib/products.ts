import { cacheLife } from 'next/cache';

import { prisma } from '@/lib/prisma';
import { toProductWithImages } from '@/lib/product';

export const getProducts = async () => {
  'use cache';
  cacheLife('hours');
  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
    include: { images: true },
  });

  return products.map(toProductWithImages);
};

export const getProductBySlug = async (slug: string) => {
  'use cache';
  cacheLife('hours');
  return prisma.product.findUnique({ where: { slug } });
};

export const getProductWithImages = async (slug: string) => {
  'use cache';
  cacheLife('hours');
  const product = await prisma.product.findUnique({
    where: { slug },
    include: { images: true, category: true },
  });

  if (!product) {
    return null;
  }

  // Convert `basePrice` (Decimal) so the return value is serializable
  // across the RSC/cache boundary.
  return { ...product, basePrice: Number(product.basePrice) };
};

export const getDiscountedProducts = async () => {
  'use cache';
  cacheLife('hours');
  const products = await prisma.product.findMany({
    where: { discountPercentage: { gt: 0 }, isActive: true },
    orderBy: { discountPercentage: 'desc' },
    include: { images: true },
  });

  return products.map(toProductWithImages);
};

export const getRecommendedProducts = async (
  categoryId: string,
  excludeSlug: string,
  limit = 6,
) => {
  'use cache';
  cacheLife('hours');
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      categoryId,
      slug: { not: excludeSlug },
    },
    orderBy: { discountPercentage: 'desc' },
    take: limit,
    include: { images: true },
  });

  return products.map(toProductWithImages);
};
