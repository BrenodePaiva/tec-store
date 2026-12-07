import { DomainError } from '@/shared/domain/errors';

import type { ReviewUseCaseDeps } from './deps';

const REVIEW_NOT_FOUND_MESSAGE = 'Avaliação não encontrada. Atualize a página e tente novamente.';
const REVIEW_FORBIDDEN_MESSAGE = 'Você só pode excluir a sua própria avaliação.';

export async function deleteReview(
  { reviewRepository }: Pick<ReviewUseCaseDeps, 'reviewRepository'>,
  input: { reviewId: string; userId: string },
): Promise<void> {
  const review = await reviewRepository.findById(input.reviewId);

  if (!review) {
    throw new DomainError('REVIEW_NOT_FOUND', REVIEW_NOT_FOUND_MESSAGE);
  }

  if (review.userId !== input.userId) {
    throw new DomainError('REVIEW_FORBIDDEN', REVIEW_FORBIDDEN_MESSAGE);
  }

  await reviewRepository.delete(review.id);
}
