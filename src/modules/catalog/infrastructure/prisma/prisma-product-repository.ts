import 'server-only';

import { prisma } from '@/lib/prisma';
import type { ProductRepository } from '@/modules/catalog/application/ports/product-repository';

import { buildAdminProductsWhere } from './filters';
import { toProduct, toProductWithCategory } from './mappers';

export const prismaProductRepository: ProductRepository = {
  async findAllActive() {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      include: { images: true },
    });

    return products.map(toProduct);
  },

  async findBySlug(slug) {
    const product = await prisma.product.findUnique({
      where: { slug },
      include: { images: true, category: true },
    });

    return product ? toProductWithCategory(product) : null;
  },

  async findDiscounted({ limit } = {}) {
    const products = await prisma.product.findMany({
      where: { discountPercentage: { gt: 0 }, isActive: true },
      orderBy: { discountPercentage: 'desc' },
      include: { images: true },
      ...(limit ? { take: limit } : {}),
    });

    return products.map(toProduct);
  },

  async findRecommended({ categoryId, excludeSlug, limit }) {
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

    return products.map(toProduct);
  },

  async countAdmin(filters) {
    return prisma.product.count({ where: buildAdminProductsWhere(filters) });
  },

  async findAdmin({ filters, skip, take }) {
    const products = await prisma.product.findMany({
      where: buildAdminProductsWhere(filters),
      orderBy: { createdAt: 'desc' },
      include: { images: true, category: true },
      skip,
      take,
    });

    return products.map(toProductWithCategory);
  },
};
