import 'server-only';

import { requireAdmin } from '@/lib/auth-guard';

import { getAdminReviews as getAdminReviewsQuery } from './application/queries/get-admin-reviews';
import { getProductReviewSummary as getProductReviewSummaryQuery } from './application/queries/get-product-review-summary';
import { getProductReviews as getProductReviewsQuery } from './application/queries/get-product-reviews';
import {
  getHelpfulReviewIds as getHelpfulReviewIdsQuery,
  getUserReviewedProductIds as getUserReviewedProductIdsQuery,
  getUserReviewRatings as getUserReviewRatingsQuery,
} from './application/queries/get-review-interactions';
import { getReviewViewerState as getReviewViewerStateQuery } from './application/queries/get-review-viewer-state';
import { deleteReview as deleteReviewUseCase } from './application/use-cases/delete-review';
import { deleteReviewAsAdmin as deleteReviewAsAdminUseCase } from './application/use-cases/delete-review-as-admin';
import {
  deleteStoreReply as deleteStoreReplyUseCase,
  upsertStoreReply as upsertStoreReplyUseCase,
} from './application/use-cases/manage-store-reply';
import { moderateReview as moderateReviewUseCase } from './application/use-cases/moderate-review';
import { saveReview as saveReviewUseCase } from './application/use-cases/save-review';
import { toggleHelpfulVote as toggleHelpfulVoteUseCase } from './application/use-cases/toggle-helpful-vote';
import { prismaPurchaseVerifier } from './infrastructure/prisma/prisma-purchase-verifier';
import { prismaReviewRepository } from './infrastructure/prisma/prisma-review-repository';

const deps = {
  reviewRepository: prismaReviewRepository,
  purchaseVerifier: prismaPurchaseVerifier,
};

export const getProductReviews = (
  productId: string,
  filters: Parameters<typeof getProductReviewsQuery>[2],
) => getProductReviewsQuery(deps, productId, filters);

export const getProductReviewSummary = (productId: string) =>
  getProductReviewSummaryQuery(deps, productId);

export const getReviewViewerState = (input: { productId: string; userId: string }) =>
  getReviewViewerStateQuery(deps, input);

export const getHelpfulReviewIds = (userId: string, reviewIds: string[]) =>
  getHelpfulReviewIdsQuery(deps, userId, reviewIds);

export const getUserReviewedProductIds = (userId: string, productIds: string[]) =>
  getUserReviewedProductIdsQuery(deps, userId, productIds);

export const getUserReviewRatings = (userId: string, productIds: string[]) =>
  getUserReviewRatingsQuery(deps, userId, productIds);

export const getAdminReviews = async (filters: Parameters<typeof getAdminReviewsQuery>[1]) => {
  await requireAdmin();

  return getAdminReviewsQuery(deps, filters);
};

export const saveReview = (input: Parameters<typeof saveReviewUseCase>[1]) =>
  saveReviewUseCase(deps, input);

export const deleteReview = (input: Parameters<typeof deleteReviewUseCase>[1]) =>
  deleteReviewUseCase(deps, input);

export const toggleHelpfulVote = (input: Parameters<typeof toggleHelpfulVoteUseCase>[1]) =>
  toggleHelpfulVoteUseCase(deps, input);

export const moderateReview = (input: Parameters<typeof moderateReviewUseCase>[1]) =>
  moderateReviewUseCase(deps, input);

export const deleteReviewAsAdmin = (input: Parameters<typeof deleteReviewAsAdminUseCase>[1]) =>
  deleteReviewAsAdminUseCase(deps, input);

export const upsertStoreReply = (input: Parameters<typeof upsertStoreReplyUseCase>[1]) =>
  upsertStoreReplyUseCase(deps, input);

export const deleteStoreReply = (input: Parameters<typeof deleteStoreReplyUseCase>[1]) =>
  deleteStoreReplyUseCase(deps, input);

export {
  ADMIN_REVIEWS_PAGE_SIZE,
  REVIEWS_PAGE_SIZE,
  parseAdminReviewFilters,
  parseAdminReviewStatus,
  parseReviewFilters,
} from './application/filters';
export * from './domain';
export type { ToggleHelpfulResult } from './application/ports/review-repository';
