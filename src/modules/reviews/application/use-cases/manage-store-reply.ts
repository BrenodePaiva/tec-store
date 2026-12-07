import { DomainError } from '@/shared/domain/errors';

import type { StoreReply } from '../../domain';
import type { ReviewRepository } from '../ports/review-repository';

const REVIEW_NOT_FOUND_MESSAGE = 'Avaliação não encontrada. Atualize a página e tente novamente.';
const REPLY_NOT_FOUND_MESSAGE = 'Resposta não encontrada. Atualize a página e tente novamente.';

export async function upsertStoreReply(
  { reviewRepository }: { reviewRepository: ReviewRepository },
  input: { reviewId: string; authorId: string; content: string },
): Promise<StoreReply> {
  const review = await reviewRepository.findById(input.reviewId);

  if (!review) {
    throw new DomainError('REVIEW_NOT_FOUND', REVIEW_NOT_FOUND_MESSAGE);
  }

  return reviewRepository.upsertReply({
    reviewId: review.id,
    authorId: input.authorId,
    content: input.content.trim(),
  });
}

export async function deleteStoreReply(
  { reviewRepository }: { reviewRepository: ReviewRepository },
  input: { reviewId: string },
): Promise<void> {
  const review = await reviewRepository.findById(input.reviewId);

  if (!review) {
    throw new DomainError('REVIEW_NOT_FOUND', REVIEW_NOT_FOUND_MESSAGE);
  }

  if (!review.reply) {
    throw new DomainError('REVIEW_REPLY_NOT_FOUND', REPLY_NOT_FOUND_MESSAGE);
  }

  await reviewRepository.deleteReply(review.id);
}
