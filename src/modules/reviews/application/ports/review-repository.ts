import type {
  AdminReviewFilters,
  AdminReviewPage,
  ProductReview,
  Rating,
  ReviewFilters,
  ReviewPage,
  ReviewStatus,
  ReviewSummary,
  ReviewUpdateData,
  ReviewWriteData,
  StoreReply,
} from '../../domain';

export type ToggleHelpfulResult = {
  helpful: boolean;
  helpfulCount: number;
};

export type StoreReplyWriteData = {
  reviewId: string;
  authorId: string;
  content: string;
};

export type UserReviewRating = {
  productId: string;
  rating: Rating;
};

export interface ReviewRepository {
  findPublished(page: ReviewFilters & { productId: string }): Promise<ReviewPage>;
  findSummary(productId: string): Promise<ReviewSummary>;
  findByProductAndUser(productId: string, userId: string): Promise<ProductReview | null>;
  findById(id: string): Promise<ProductReview | null>;
  findReviewedProductIds(userId: string, productIds: string[]): Promise<string[]>;
  findUserReviewRatings(userId: string, productIds: string[]): Promise<UserReviewRating[]>;
  findHelpfulReviewIds(userId: string, reviewIds: string[]): Promise<string[]>;
  create(input: ReviewWriteData): Promise<ProductReview>;
  update(id: string, input: ReviewUpdateData): Promise<ProductReview>;
  delete(id: string): Promise<void>;
  toggleHelpful(input: { reviewId: string; userId: string }): Promise<ToggleHelpfulResult>;
  findAdmin(filters: AdminReviewFilters): Promise<AdminReviewPage>;
  setStatus(id: string, status: ReviewStatus): Promise<ProductReview>;
  upsertReply(input: StoreReplyWriteData): Promise<StoreReply>;
  deleteReply(reviewId: string): Promise<void>;
}
