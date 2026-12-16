import 'server-only';

import { prisma } from '@/lib/prisma';
import type { CategoryRepository } from '@/modules/catalog/application/ports/category-repository';
import { DomainError } from '@/shared/domain/errors';

import { toAdminCategory, toCategory, toCategoryWithProducts } from './mappers';
import { isPrismaErrorCode } from './prisma-errors';

const SLUG_TAKEN_MESSAGE = 'Já existe uma categoria com este slug.';
const CATEGORY_NOT_FOUND_MESSAGE = 'Categoria não encontrada.';
const CATEGORY_HAS_PRODUCTS_MESSAGE =
  'Esta categoria possui produtos vinculados. Remova ou mova os produtos antes de excluir.';

export const prismaCategoryRepository: CategoryRepository = {
  async findAll() {
    const categories = await prisma.category.findMany({ orderBy: { name: 'asc' } });

    return categories.map(toCategory);
  },

  async findBySlug(slug) {
    const category = await prisma.category.findUnique({ where: { slug } });

    return category ? toCategory(category) : null;
  },

  async findWithActiveProducts(slug, { limit } = {}) {
    const category = await prisma.category.findUnique({
      where: { slug },
      include: {
        products: {
          where: { isActive: true },
          orderBy: { createdAt: 'desc' },
          include: { images: true },
          ...(limit ? { take: limit } : {}),
        },
      },
    });

    return category ? toCategoryWithProducts(category) : null;
  },

  async findAdminList() {
    const categories = await prisma.category.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { products: true } },
      },
    });

    return categories.map(toAdminCategory);
  },

  async findOptions() {
    return prisma.category.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true },
    });
  },

  async findById(id) {
    const category = await prisma.category.findUnique({ where: { id } });

    return category ? toCategory(category) : null;
  },

  async existsBySlug(slug) {
    const category = await prisma.category.findUnique({
      where: { slug },
      select: { id: true },
    });

    return category !== null;
  },

  async create(input) {
    try {
      const category = await prisma.category.create({ data: input });

      return toCategory(category);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new DomainError('SLUG_TAKEN', SLUG_TAKEN_MESSAGE);
      }

      throw error;
    }
  },

  async update(id, input) {
    try {
      const category = await prisma.category.update({ where: { id }, data: input });

      return toCategory(category);
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new DomainError('SLUG_TAKEN', SLUG_TAKEN_MESSAGE);
      }

      if (isPrismaErrorCode(error, 'P2025')) {
        throw new DomainError('CATEGORY_NOT_FOUND', CATEGORY_NOT_FOUND_MESSAGE);
      }

      throw error;
    }
  },

  async delete(id) {
    try {
      await prisma.category.delete({ where: { id } });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2003')) {
        throw new DomainError('CATEGORY_HAS_PRODUCTS', CATEGORY_HAS_PRODUCTS_MESSAGE);
      }

      if (isPrismaErrorCode(error, 'P2025')) {
        throw new DomainError('CATEGORY_NOT_FOUND', CATEGORY_NOT_FOUND_MESSAGE);
      }

      throw error;
    }
  },

  async countProducts(categoryId) {
    return prisma.product.count({ where: { categoryId } });
  },

  async isImageInUse(imageUrl) {
    const category = await prisma.category.findFirst({
      where: { imageUrl },
      select: { id: true },
    });

    return category !== null;
  },

  async listAllImageUrls() {
    const categories = await prisma.category.findMany({
      where: { imageUrl: { not: null } },
      select: { imageUrl: true },
    });

    return categories
      .map((category) => category.imageUrl)
      .filter((imageUrl): imageUrl is string => Boolean(imageUrl));
  },
};
