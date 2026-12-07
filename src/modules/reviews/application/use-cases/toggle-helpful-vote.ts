import { DomainError } from '@/shared/domain/errors';

import type { ReviewRepository, ToggleHelpfulResult } from '../ports/review-repository';

const REVIEW_NOT_FOUND_MESSAGE = 'Avaliação não encontrada. Atualize a página e tente novamente.';
const OWN_REVIEW_MESSAGE = 'Você não pode marcar a sua própria avaliação como útil.';

export async function toggleHelpfulVote(
  { reviewRepository }: { reviewRepository: ReviewRepository },
  input: { reviewId: string; userId: string },
): Promise<ToggleHelpfulResult> {
  const review = await reviewRepository.findById(input.reviewId);

  if (!review || review.status !== 'PUBLISHED') {
    throw new DomainError('REVIEW_NOT_FOUND', REVIEW_NOT_FOUND_MESSAGE);
  }

  if (review.userId === input.userId) {
    throw new DomainError('REVIEW_FORBIDDEN', OWN_REVIEW_MESSAGE);
  }

  return reviewRepository.toggleHelpful(input);
}
