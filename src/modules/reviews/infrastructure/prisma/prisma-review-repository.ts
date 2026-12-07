import 'server-only';

import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { DomainError } from '@/shared/domain/errors';

import type {
  ReviewRepository,
  ToggleHelpfulResult,
} from '../../application/ports/review-repository';
import {
  buildDistribution,
  calculateReviewSummaryFromDistribution,
  isValidRating,
  type AdminReview,
  type AdminReviewFilters,
  type AdminReviewPage,
  type ProductReview,
  type Rating,
  type ReviewFilters,
  type ReviewStatus,
  type ReviewUpdateData,
  type ReviewWriteData,
  type StoreReply,
} from '../../domain';

const reviewInclude = {
  user: {
    select: {
      name: true,
      image: true,
      email: true,
    },
  },
  reply: {
    select: {
      content: true,
      createdAt: true,
      updatedAt: true,
    },
  },
} satisfies Prisma.ReviewInclude;

const adminReviewInclude = {
  ...reviewInclude,
  product: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
} satisfies Prisma.ReviewInclude;

type ReviewRecord = Prisma.ReviewGetPayload<{ include: typeof reviewInclude }>;
type AdminReviewRecord = Prisma.ReviewGetPayload<{ include: typeof adminReviewInclude }>;

const REVIEW_NOT_FOUND_MESSAGE = 'Avaliação não encontrada. Atualize a página e tente novamente.';
const PRODUCT_NOT_FOUND_MESSAGE = 'Produto não encontrado. Atualize a página e tente novamente.';

function toStoredRating(value: number): Rating {
  return isValidRating(value) ? value : 1;
}

function toProductReview(record: ReviewRecord): ProductReview {
  return {
    id: record.id,
    productId: record.productId,
    userId: record.userId,
    rating: toStoredRating(record.rating),
    title: record.title,
    comment: record.comment,
    status: record.status as ReviewStatus,
    helpfulCount: record.helpfulCount,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    author: {
      name: record.user.name,
      image: record.user.image,
    },
    reply: record.reply
      ? {
          content: record.reply.content,
          createdAt: record.reply.createdAt,
          updatedAt: record.reply.updatedAt,
        }
      : null,
  };
}

function toAdminReview(record: AdminReviewRecord): AdminReview {
  return {
    ...toProductReview(record),
    product: record.product,
    email: record.user.email,
  };
}

function isPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === code
  );
}

function getOrderBy(sort: ReviewFilters['sort']): Prisma.ReviewOrderByWithRelationInput {
  switch (sort) {
    case 'helpful':
      return { helpfulCount: 'desc' };
    case 'highest':
      return { rating: 'desc' };
    case 'lowest':
      return { rating: 'asc' };
    default:
      return { createdAt: 'desc' };
  }
}

async function recalculateProductRating(tx: Prisma.TransactionClient, productId: string) {
  const aggregate = await tx.review.aggregate({
    where: { productId, status: 'PUBLISHED' },
    _avg: { rating: true },
    _count: { _all: true },
  });

  await tx.product.update({
    where: { id: productId },
    data: {
      ratingAverage: Math.round((aggregate._avg.rating ?? 0) * 100) / 100,
      ratingCount: aggregate._count._all,
    },
  });
}

export const prismaReviewRepository: ReviewRepository = {
  async findPublished({ productId, page, pageSize, sort, rating }) {
    const where: Prisma.ReviewWhereInput = {
      productId,
      status: 'PUBLISHED',
      ...(rating ? { rating } : {}),
    };

    const total = await prisma.review.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(Math.max(1, page), totalPages);

    const reviews = await prisma.review.findMany({
      where,
      orderBy: [getOrderBy(sort), { createdAt: 'desc' }],
      include: reviewInclude,
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    });

    return {
      items: reviews.map(toProductReview),
      total,
      page: currentPage,
      pageSize,
      totalPages,
    };
  },

  async findSummary(productId) {
    const groups = await prisma.review.groupBy({
      by: ['rating'],
      where: { productId, status: 'PUBLISHED' },
      _count: { _all: true },
    });

    const distribution = buildDistribution([]);

    for (const group of groups) {
      if (isValidRating(group.rating)) {
        distribution[group.rating] = group._count._all;
      }
    }

    return calculateReviewSummaryFromDistribution(distribution);
  },

  async findByProductAndUser(productId, userId) {
    const review = await prisma.review.findUnique({
      where: { productId_userId: { productId, userId } },
      include: reviewInclude,
    });

    return review ? toProductReview(review) : null;
  },

  async findById(id) {
    const review = await prisma.review.findUnique({
      where: { id },
      include: reviewInclude,
    });

    return review ? toProductReview(review) : null;
  },

  async findReviewedProductIds(userId, productIds) {
    const reviews = await prisma.review.findMany({
      where: { userId, productId: { in: productIds } },
      select: { productId: true },
    });

    return reviews.map((review) => review.productId);
  },

  async findUserReviewRatings(userId, productIds) {
    const reviews = await prisma.review.findMany({
      where: { userId, productId: { in: productIds } },
      select: { productId: true, rating: true },
    });

    return reviews.map((review) => ({
      productId: review.productId,
      rating: toStoredRating(review.rating),
    }));
  },

  async findHelpfulReviewIds(userId, reviewIds) {
    const votes = await prisma.reviewHelpfulVote.findMany({
      where: { userId, reviewId: { in: reviewIds } },
      select: { reviewId: true },
    });

    return votes.map((vote) => vote.reviewId);
  },

  async create(input: ReviewWriteData) {
    try {
      return await prisma.$transaction(async (tx) => {
        const review = await tx.review.create({
          data: {
            productId: input.productId,
            userId: input.userId,
            orderId: input.orderId,
            rating: input.rating,
            title: input.title,
            comment: input.comment,
          },
          include: reviewInclude,
        });

        await recalculateProductRating(tx, input.productId);

        return toProductReview(review);
      });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2003')) {
        throw new DomainError('PRODUCT_NOT_FOUND', PRODUCT_NOT_FOUND_MESSAGE);
      }

      throw error;
    }
  },

  async update(id, input: ReviewUpdateData) {
    return prisma.$transaction(async (tx) => {
      const review = await tx.review.update({
        where: { id },
        data: {
          rating: input.rating,
          title: input.title,
          comment: input.comment,
        },
        include: reviewInclude,
      });

      await recalculateProductRating(tx, review.productId);

      return toProductReview(review);
    });
  },

  async delete(id) {
    await prisma.$transaction(async (tx) => {
      const review = await tx.review.findUnique({
        where: { id },
        select: { productId: true },
      });

      if (!review) {
        throw new DomainError('REVIEW_NOT_FOUND', REVIEW_NOT_FOUND_MESSAGE);
      }

      await tx.review.delete({ where: { id } });
      await recalculateProductRating(tx, review.productId);
    });
  },

  async toggleHelpful({ reviewId, userId }): Promise<ToggleHelpfulResult> {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.reviewHelpfulVote.findUnique({
        where: { reviewId_userId: { reviewId, userId } },
      });

      if (existing) {
        await tx.reviewHelpfulVote.delete({
          where: { reviewId_userId: { reviewId, userId } },
        });
      } else {
        await tx.reviewHelpfulVote.create({
          data: { reviewId, userId },
        });
      }

      const helpfulCount = await tx.reviewHelpfulVote.count({ where: { reviewId } });
      await tx.review.update({
        where: { id: reviewId },
        data: { helpfulCount },
      });

      return { helpful: !existing, helpfulCount };
    });
  },

  async findAdmin(filters: AdminReviewFilters): Promise<AdminReviewPage> {
    const where: Prisma.ReviewWhereInput = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.rating ? { rating: filters.rating } : {}),
      ...(filters.query
        ? {
            OR: [
              { product: { name: { contains: filters.query, mode: 'insensitive' } } },
              { user: { name: { contains: filters.query, mode: 'insensitive' } } },
              { user: { email: { contains: filters.query, mode: 'insensitive' } } },
              { comment: { contains: filters.query, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const total = await prisma.review.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / filters.pageSize));
    const currentPage = Math.min(Math.max(1, filters.page), totalPages);

    const reviews = await prisma.review.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: adminReviewInclude,
      skip: (currentPage - 1) * filters.pageSize,
      take: filters.pageSize,
    });

    return {
      items: reviews.map(toAdminReview),
      total,
      page: currentPage,
      pageSize: filters.pageSize,
      totalPages,
    };
  },

  async setStatus(id, status) {
    return prisma.$transaction(async (tx) => {
      const review = await tx.review.update({
        where: { id },
        data: { status },
        include: reviewInclude,
      });

      await recalculateProductRating(tx, review.productId);

      return toProductReview(review);
    });
  },

  async upsertReply({ reviewId, authorId, content }) {
    const reply = await prisma.reviewReply.upsert({
      where: { reviewId },
      update: { content, authorId },
      create: { reviewId, authorId, content },
      select: {
        content: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return reply satisfies StoreReply;
  },

  async deleteReply(reviewId) {
    await prisma.reviewReply.deleteMany({ where: { reviewId } });
  },
};
