import {
  calculateReviewSummary,
  type AdminReview,
  type AdminReviewFilters,
  type AdminReviewPage,
  type ProductReview,
  type ReviewPage,
  type ReviewStatus,
  type ReviewUpdateData,
  type ReviewWriteData,
  type StoreReply,
} from '../../domain';
import type { PaidOrder, PurchaseVerifier } from '../ports/purchase-verifier';
import type { ReviewRepository, ToggleHelpfulResult } from '../ports/review-repository';

const BASE_DATE = new Date('2026-01-01T00:00:00.000Z');

export const makeReview = (overrides: Partial<ProductReview> = {}): ProductReview => ({
  id: 'review-1',
  productId: 'product-1',
  userId: 'user-1',
  rating: 5,
  title: null,
  comment: 'Produto excelente, recomendo demais.',
  status: 'PUBLISHED',
  helpfulCount: 0,
  createdAt: BASE_DATE,
  updatedAt: BASE_DATE,
  author: {
    name: 'Cliente Teste',
    image: null,
  },
  reply: null,
  ...overrides,
});

export function createInMemoryPurchaseVerifier(
  purchases: Array<{ userId: string; productId: string; orderId: string }> = [],
): PurchaseVerifier {
  return {
    async findPaidOrderForProduct(userId, productId): Promise<PaidOrder | null> {
      const purchase = purchases.find(
        (item) => item.userId === userId && item.productId === productId,
      );

      return purchase ? { orderId: purchase.orderId } : null;
    },
  };
}

export function createInMemoryReviewRepository(seed: ProductReview[] = []) {
  const reviews = new Map(seed.map((review) => [review.id, { ...review }]));
  const votes = new Set<string>();
  let sequence = seed.length;

  const getVoteKey = (reviewId: string, userId: string) => `${reviewId}:${userId}`;

  const repository: ReviewRepository = {
    async findPublished({ productId, page, pageSize, sort, rating }): Promise<ReviewPage> {
      let items = [...reviews.values()].filter(
        (review) =>
          review.productId === productId &&
          review.status === 'PUBLISHED' &&
          (!rating || review.rating === rating),
      );

      items = items.sort((a, b) => {
        if (sort === 'helpful') {
          return b.helpfulCount - a.helpfulCount || b.createdAt.getTime() - a.createdAt.getTime();
        }

        if (sort === 'highest' || sort === 'lowest') {
          const direction = sort === 'highest' ? b.rating - a.rating : a.rating - b.rating;

          return direction || b.createdAt.getTime() - a.createdAt.getTime();
        }

        return b.createdAt.getTime() - a.createdAt.getTime();
      });

      const total = items.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const currentPage = Math.min(Math.max(1, page), totalPages);

      return {
        items: items.slice((currentPage - 1) * pageSize, currentPage * pageSize),
        total,
        page: currentPage,
        pageSize,
        totalPages,
      };
    },

    async findSummary(productId) {
      const ratings = [...reviews.values()]
        .filter((review) => review.productId === productId && review.status === 'PUBLISHED')
        .map((review) => review.rating);

      return calculateReviewSummary(ratings);
    },

    async findByProductAndUser(productId, userId) {
      return (
        [...reviews.values()].find(
          (review) => review.productId === productId && review.userId === userId,
        ) ?? null
      );
    },

    async findById(id) {
      return reviews.get(id) ?? null;
    },

    async findReviewedProductIds(userId, productIds) {
      return [...reviews.values()]
        .filter((review) => review.userId === userId && productIds.includes(review.productId))
        .map((review) => review.productId);
    },

    async findUserReviewRatings(userId, productIds) {
      return [...reviews.values()]
        .filter((review) => review.userId === userId && productIds.includes(review.productId))
        .map((review) => ({ productId: review.productId, rating: review.rating }));
    },

    async findHelpfulReviewIds(userId, reviewIds) {
      return reviewIds.filter((reviewId) => votes.has(getVoteKey(reviewId, userId)));
    },

    async create(input: ReviewWriteData) {
      sequence += 1;
      const review = makeReview({
        id: `review-${sequence}`,
        productId: input.productId,
        userId: input.userId,
        rating: input.rating,
        title: input.title,
        comment: input.comment,
        status: 'PUBLISHED',
        helpfulCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      reviews.set(review.id, review);

      return review;
    },

    async update(id, input: ReviewUpdateData) {
      const current = reviews.get(id);

      if (!current) {
        throw new Error(`Review ${id} not found`);
      }

      const review = {
        ...current,
        rating: input.rating,
        title: input.title,
        comment: input.comment,
        updatedAt: new Date(),
      };

      reviews.set(id, review);

      return review;
    },

    async delete(id) {
      reviews.delete(id);

      for (const key of votes) {
        if (key.startsWith(`${id}:`)) {
          votes.delete(key);
        }
      }
    },

    async toggleHelpful({ reviewId, userId }): Promise<ToggleHelpfulResult> {
      const review = reviews.get(reviewId);

      if (!review) {
        throw new Error(`Review ${reviewId} not found`);
      }

      const key = getVoteKey(reviewId, userId);
      const existing = votes.has(key);

      if (existing) {
        votes.delete(key);
      } else {
        votes.add(key);
      }

      const helpfulCount = [...votes].filter((vote) => vote.startsWith(`${reviewId}:`)).length;
      const updated = { ...review, helpfulCount };

      reviews.set(reviewId, updated);

      return { helpful: !existing, helpfulCount };
    },

    async findAdmin(filters: AdminReviewFilters): Promise<AdminReviewPage> {
      const items: AdminReview[] = [...reviews.values()]
        .filter(
          (review) =>
            (!filters.status || review.status === filters.status) &&
            (!filters.rating || review.rating === filters.rating) &&
            (!filters.query ||
              review.comment.toLowerCase().includes(filters.query.toLowerCase()) ||
              review.author.name.toLowerCase().includes(filters.query.toLowerCase())),
        )
        .map((review) => ({
          ...review,
          product: { id: review.productId, name: 'Produto', slug: 'produto' },
          email: 'cliente@teste.com',
        }));

      const total = items.length;
      const totalPages = Math.max(1, Math.ceil(total / filters.pageSize));
      const currentPage = Math.min(Math.max(1, filters.page), totalPages);

      return {
        items: items.slice((currentPage - 1) * filters.pageSize, currentPage * filters.pageSize),
        total,
        page: currentPage,
        pageSize: filters.pageSize,
        totalPages,
      };
    },

    async setStatus(id, status: ReviewStatus) {
      const current = reviews.get(id);

      if (!current) {
        throw new Error(`Review ${id} not found`);
      }

      const review = { ...current, status, updatedAt: new Date() };

      reviews.set(id, review);

      return review;
    },

    async upsertReply({ reviewId, content }): Promise<StoreReply> {
      const current = reviews.get(reviewId);

      if (!current) {
        throw new Error(`Review ${reviewId} not found`);
      }

      const reply: StoreReply = {
        content,
        createdAt: current.reply?.createdAt ?? new Date(),
        updatedAt: new Date(),
      };

      reviews.set(reviewId, { ...current, reply });

      return reply;
    },

    async deleteReply(reviewId) {
      const current = reviews.get(reviewId);

      if (current) {
        reviews.set(reviewId, { ...current, reply: null });
      }
    },
  };

  return { repository, reviews, votes };
}
