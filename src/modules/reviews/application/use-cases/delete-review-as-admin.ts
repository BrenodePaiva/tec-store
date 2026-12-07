import { DomainError } from '@/shared/domain/errors';

import type { ReviewRepository } from '../ports/review-repository';

const REVIEW_NOT_FOUND_MESSAGE = 'Avaliação não encontrada. Atualize a página e tente novamente.';

export async function deleteReviewAsAdmin(
  { reviewRepository }: { reviewRepository: ReviewRepository },
  input: { reviewId: string },
): Promise<void> {
  const review = await reviewRepository.findById(input.reviewId);

  if (!review) {
    throw new DomainError('REVIEW_NOT_FOUND', REVIEW_NOT_FOUND_MESSAGE);
  }

  await reviewRepository.delete(review.id);
}
