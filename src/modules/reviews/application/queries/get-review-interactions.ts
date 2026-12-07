import type { ReviewRepository } from '../ports/review-repository';

export async function getHelpfulReviewIds(
  { reviewRepository }: { reviewRepository: ReviewRepository },
  userId: string,
  reviewIds: string[],
): Promise<string[]> {
  if (reviewIds.length === 0) {
    return [];
  }

  return reviewRepository.findHelpfulReviewIds(userId, reviewIds);
}

export async function getUserReviewedProductIds(
  { reviewRepository }: { reviewRepository: ReviewRepository },
  userId: string,
  productIds: string[],
): Promise<string[]> {
  if (productIds.length === 0) {
    return [];
  }

  return reviewRepository.findReviewedProductIds(userId, productIds);
}

export async function getUserReviewRatings(
  { reviewRepository }: { reviewRepository: ReviewRepository },
  userId: string,
  productIds: string[],
) {
  if (productIds.length === 0) {
    return [];
  }

  return reviewRepository.findUserReviewRatings(userId, productIds);
}
