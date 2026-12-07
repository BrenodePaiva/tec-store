import { DomainError } from '@/shared/domain/errors';

import { normalizeReviewInput, type ProductReview, type SaveReviewInput } from '../../domain';

import type { ReviewUseCaseDeps } from './deps';

const INVALID_REVIEW_MESSAGE = 'Revise a nota e o comentário da avaliação.';
const PURCHASE_REQUIRED_MESSAGE = 'Apenas clientes que compraram este produto podem avaliá-lo.';

export async function saveReview(
  { reviewRepository, purchaseVerifier }: ReviewUseCaseDeps,
  input: SaveReviewInput,
): Promise<ProductReview> {
  const normalized = normalizeReviewInput(input);

  if (!normalized) {
    throw new DomainError('REVIEW_INVALID_DATA', INVALID_REVIEW_MESSAGE);
  }

  const existing = await reviewRepository.findByProductAndUser(input.productId, input.userId);

  if (existing) {
    // Editing an existing review keeps its moderation status. A hidden review
    // must not become public again just because the author changed the text.
    return reviewRepository.update(existing.id, {
      rating: normalized.rating,
      title: normalized.title,
      comment: normalized.comment,
    });
  }

  const purchase = await purchaseVerifier.findPaidOrderForProduct(input.userId, input.productId);

  if (!purchase) {
    throw new DomainError('REVIEW_PURCHASE_REQUIRED', PURCHASE_REQUIRED_MESSAGE);
  }

  return reviewRepository.create({
    ...normalized,
    orderId: purchase.orderId,
  });
}
