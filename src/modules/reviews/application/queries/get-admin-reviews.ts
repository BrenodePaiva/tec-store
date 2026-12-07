import type { AdminReviewFilters, AdminReviewPage } from '../../domain';
import type { ReviewRepository } from '../ports/review-repository';

export async function getAdminReviews(
  { reviewRepository }: { reviewRepository: ReviewRepository },
  filters: AdminReviewFilters,
): Promise<AdminReviewPage> {
  return reviewRepository.findAdmin(filters);
}
