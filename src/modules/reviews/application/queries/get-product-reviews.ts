import type { ReviewFilters, ReviewPage } from '../../domain';
import type { ReviewRepository } from '../ports/review-repository';

export async function getProductReviews(
  { reviewRepository }: { reviewRepository: ReviewRepository },
  productId: string,
  filters: ReviewFilters,
): Promise<ReviewPage> {
  return reviewRepository.findPublished({ productId, ...filters });
}
