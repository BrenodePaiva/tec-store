import type { ReviewViewerState } from '../../domain';
import type { PurchaseVerifier } from '../ports/purchase-verifier';
import type { ReviewRepository } from '../ports/review-repository';

export type ReviewViewerDeps = {
  reviewRepository: ReviewRepository;
  purchaseVerifier: PurchaseVerifier;
};

export async function getReviewViewerState(
  { reviewRepository, purchaseVerifier }: ReviewViewerDeps,
  input: { productId: string; userId: string },
): Promise<ReviewViewerState> {
  const [review, purchase] = await Promise.all([
    reviewRepository.findByProductAndUser(input.productId, input.userId),
    purchaseVerifier.findPaidOrderForProduct(input.userId, input.productId),
  ]);

  return {
    hasPurchased: purchase !== null || review !== null,
    review,
  };
}
