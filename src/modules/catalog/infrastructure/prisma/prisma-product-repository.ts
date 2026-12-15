import 'server-only';

import { prisma } from '@/lib/prisma';
import type { ProductRepository } from '@/modules/catalog/application/ports/product-repository';
import { DomainError } from '@/shared/domain/errors';

import { buildAdminProductsWhere } from './filters';
import { toProduct, toProductWithCategory } from './mappers';
import { isPrismaErrorCode } from './prisma-errors';

const SLUG_TAKEN_MESSAGE = 'Já existe um produto com este slug.';
const CATEGORY_NOT_FOUND_MESSAGE = 'Categoria não encontrada.';
const PRODUCT_NOT_FOUND_MESSAGE = 'Produto não encontrado. Atualize a página e tente novamente.';

export const prismaProductRepository: ProductRepository = {
  async findAllActive({ limit } = {}) {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      include: { images: true },
      ...(limit ? { take: limit } : {}),
    });

    return products.map(toProduct);
  },

  async searchActive({ query, limit }) {
    // The ILIKE predicates below are accelerated by the pg_trgm GIN indexes
    // added in migration 20261215125000_add_catalog_search_trigram_indexes.
    const terms = query.split(/\s+/).filter(Boolean);

    if (terms.length === 0) {
      return [];
    }

    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        AND: terms.map((term) => ({
          OR: [
            { name: { contains: term, mode: 'insensitive' } },
            { description: { contains: term, mode: 'insensitive' } },
          ],
        })),
      },
      orderBy: { name: 'asc' },
      include: { images: true },
      ...(limit ? { take: limit } : {}),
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

  async findById(id) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: { images: true },
    });

    return product ? toProduct(product) : null;
  },

  async findActiveByIds(ids) {
    if (ids.length === 0) {
      return [];
    }

    const products = await prisma.product.findMany({
      where: { id: { in: ids }, isActive: true },
      include: { images: true },
    });

    return products.map(toProduct);
  },

  async existsBySlug(slug) {
    const product = await prisma.product.findUnique({
      where: { slug },
      select: { id: true },
    });

    return product !== null;
  },

  async create(input) {
    try {
      const product = await prisma.$transaction(async (tx) => {
        const created = await tx.product.create({
          data: {
            name: input.name,
            slug: input.slug,
            description: input.description,
            basePrice: input.basePrice.amount,
            discountPercentage: input.discountPercentage,
            stock: input.stock,
            isActive: input.isActive,
            categoryId: input.categoryId,
            images: {
              create: input.images.map((image) => ({
                imageUrl: image.imageUrl,
                alt: image.alt,
                isPrimary: image.isPrimary,
              })),
            },
          },
          include: { images: true },
        });

        await tx.stripeSyncOutbox.deleteMany({
          where: { productId: created.id, status: { in: ['PENDING', 'FAILED'] } },
        });
        await tx.stripeSyncOutbox.create({
          data: { productId: created.id, operation: 'SYNC' },
        });

        return created;
      });

      return toProduct(product);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new DomainError('SLUG_TAKEN', SLUG_TAKEN_MESSAGE);
      }

      if (isPrismaErrorCode(error, 'P2003')) {
        throw new DomainError('CATEGORY_NOT_FOUND', CATEGORY_NOT_FOUND_MESSAGE);
      }

      throw error;
    }
  },

  async update(id, input) {
    try {
      const product = await prisma.$transaction(async (tx) => {
        await tx.productImage.deleteMany({ where: { productId: id } });

        const updated = await tx.product.update({
          where: { id },
          data: {
            name: input.name,
            slug: input.slug,
            description: input.description,
            basePrice: input.basePrice.amount,
            discountPercentage: input.discountPercentage,
            stock: input.stock,
            isActive: input.isActive,
            categoryId: input.categoryId,
            images: {
              create: input.images.map((image) => ({
                imageUrl: image.imageUrl,
                alt: image.alt,
                isPrimary: image.isPrimary,
              })),
            },
          },
          include: { images: true },
        });

        await tx.stripeSyncOutbox.deleteMany({
          where: { productId: id, status: { in: ['PENDING', 'FAILED'] } },
        });
        await tx.stripeSyncOutbox.create({
          data: { productId: id, operation: 'SYNC' },
        });

        return updated;
      });

      return toProduct(product);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new DomainError('SLUG_TAKEN', SLUG_TAKEN_MESSAGE);
      }

      if (isPrismaErrorCode(error, 'P2003')) {
        throw new DomainError('CATEGORY_NOT_FOUND', CATEGORY_NOT_FOUND_MESSAGE);
      }

      if (isPrismaErrorCode(error, 'P2025')) {
        throw new DomainError('PRODUCT_NOT_FOUND', PRODUCT_NOT_FOUND_MESSAGE);
      }

      throw error;
    }
  },

  async delete(id) {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.productImage.deleteMany({ where: { productId: id } });
        await tx.product.delete({ where: { id } });
        await tx.stripeSyncOutbox.deleteMany({
          where: { productId: id, status: { in: ['PENDING', 'FAILED'] } },
        });
        await tx.stripeSyncOutbox.create({
          data: { productId: id, operation: 'ARCHIVE' },
        });
      });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new DomainError('PRODUCT_NOT_FOUND', PRODUCT_NOT_FOUND_MESSAGE);
      }

      throw error;
    }
  },

  async updateStripePriceId(id, stripePriceId) {
    await prisma.product.update({
      where: { id },
      data: { stripePriceId },
    });
  },

  async isImageInUse(imageUrl) {
    const image = await prisma.productImage.findFirst({
      where: { imageUrl },
      select: { id: true },
    });

    return image !== null;
  },

  async listAllImageUrls() {
    const images = await prisma.productImage.findMany({
      select: { imageUrl: true },
    });

    return images.map((image) => image.imageUrl);
  },
};
