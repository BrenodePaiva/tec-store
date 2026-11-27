import { cacheLife } from 'next/cache';

import type { Prisma } from '@/generated/prisma/client';
import type { Category } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { toProductWithImages, type ProductWithImages } from '@/lib/product';
import type { AdminProductFilters } from '@/lib/products-filters';

export const ADMIN_PRODUCTS_PAGE_SIZE = 10;

export type AdminProduct = ProductWithImages & {
  category: Pick<Category, 'id' | 'name' | 'slug'>;
};

export type AdminProductsPage = {
  products: AdminProduct[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

type GetAdminProductsParams = {
  page?: number;
  pageSize?: number;
} & AdminProductFilters;

/** Admin listing: includes inactive products and is intentionally not cached. */
export const getAdminProducts = async ({
  page = 1,
  pageSize = ADMIN_PRODUCTS_PAGE_SIZE,
  q,
  category,
  status,
  stock,
}: GetAdminProductsParams = {}): Promise<AdminProductsPage> => {
  const where: Prisma.ProductWhereInput = {};

  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { slug: { contains: q, mode: 'insensitive' } },
    ];
  }

  if (category) {
    where.category = { slug: category };
  }

  if (status) {
    where.isActive = status === 'active';
  }

  if (stock) {
    where.stock = stock === 'in' ? { gt: 0 } : 0;
  }

  const total = await prisma.product.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);

  const products = await prisma.product.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { images: true, category: true },
    skip: (currentPage - 1) * pageSize,
    take: pageSize,
  });

  return {
    products: products.map((product) => ({
      ...product,
      basePrice: Number(product.basePrice),
    })),
    total,
    page: currentPage,
    pageSize,
    totalPages,
  };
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
