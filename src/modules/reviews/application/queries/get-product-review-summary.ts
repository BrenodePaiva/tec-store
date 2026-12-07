import type { ReviewSummary } from '../../domain';
import type { ReviewRepository } from '../ports/review-repository';

export async function getProductReviewSummary(
  { reviewRepository }: { reviewRepository: ReviewRepository },
  productId: string,
): Promise<ReviewSummary> {
  return reviewRepository.findSummary(productId);
}
