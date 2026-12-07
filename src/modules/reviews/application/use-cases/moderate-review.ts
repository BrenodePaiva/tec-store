import { DomainError } from '@/shared/domain/errors';

import type { ProductReview, ReviewStatus } from '../../domain';
import type { ReviewRepository } from '../ports/review-repository';

const REVIEW_NOT_FOUND_MESSAGE = 'Avaliação não encontrada. Atualize a página e tente novamente.';

export async function moderateReview(
  { reviewRepository }: { reviewRepository: ReviewRepository },
  input: { reviewId: string; status: ReviewStatus },
): Promise<ProductReview> {
  const review = await reviewRepository.findById(input.reviewId);

  if (!review) {
    throw new DomainError('REVIEW_NOT_FOUND', REVIEW_NOT_FOUND_MESSAGE);
  }

  return reviewRepository.setStatus(review.id, input.status);
}
