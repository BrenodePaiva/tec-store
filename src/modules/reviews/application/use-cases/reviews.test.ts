import { describe, expect, it } from 'vitest';

import {
  createInMemoryPurchaseVerifier,
  createInMemoryReviewRepository,
  makeReview,
} from '../testing/fakes';

import { deleteReview } from './delete-review';
import { deleteReviewAsAdmin } from './delete-review-as-admin';
import { deleteStoreReply, upsertStoreReply } from './manage-store-reply';
import { moderateReview } from './moderate-review';
import { saveReview } from './save-review';
import { toggleHelpfulVote } from './toggle-helpful-vote';

const validInput = {
  productId: 'product-1',
  userId: 'user-1',
  rating: 5,
  title: 'Excelente',
  comment: 'Produto excelente e entrega rápida.',
};

const setup = (
  reviews = [makeReview()],
  purchases?: Array<{ userId: string; productId: string; orderId: string }>,
) => {
  const { repository, reviews: stored, votes } = createInMemoryReviewRepository(reviews);
  const purchaseVerifier = createInMemoryPurchaseVerifier(
    purchases ?? [{ userId: 'user-1', productId: 'product-1', orderId: 'order-1' }],
  );

  return {
    deps: { reviewRepository: repository, purchaseVerifier },
    repository,
    reviews: stored,
    votes,
  };
};

describe('saveReview', () => {
  it('requires a paid order before creating a review', async () => {
    const { deps } = setup([], []);

    await expect(saveReview(deps, validInput)).rejects.toMatchObject({
      code: 'REVIEW_PURCHASE_REQUIRED',
    });
  });

  it('creates a review for a verified purchase', async () => {
    const { deps, reviews } = setup(
      [],
      [{ userId: 'user-1', productId: 'product-1', orderId: 'order-1' }],
    );

    const review = await saveReview(deps, validInput);

    expect(review).toMatchObject({
      productId: 'product-1',
      userId: 'user-1',
      rating: 5,
      status: 'PUBLISHED',
    });
    expect(reviews.get(review.id)).toBeDefined();
  });

  it('updates the existing review without changing its moderation status', async () => {
    const { deps, reviews } = setup([
      makeReview({ id: 'review-hidden', status: 'HIDDEN', rating: 3 }),
    ]);

    const review = await saveReview(deps, {
      ...validInput,
      rating: 4,
      comment: 'Atualizei minha opinião depois de usar por mais tempo.',
    });

    expect(review).toMatchObject({ id: 'review-hidden', rating: 4, status: 'HIDDEN' });
    expect(reviews.get('review-hidden')?.status).toBe('HIDDEN');
  });

  it('rejects invalid input', async () => {
    const { deps } = setup();

    await expect(
      saveReview(deps, {
        ...validInput,
        rating: 7,
      }),
    ).rejects.toMatchObject({ code: 'REVIEW_INVALID_DATA' });
  });
});

describe('deleteReview', () => {
  it('deletes the review owned by the user', async () => {
    const { deps, reviews } = setup();

    await deleteReview(deps, { reviewId: 'review-1', userId: 'user-1' });

    expect(reviews.has('review-1')).toBe(false);
  });

  it('forbids deleting another user review', async () => {
    const { deps } = setup();

    await expect(
      deleteReview(deps, { reviewId: 'review-1', userId: 'user-2' }),
    ).rejects.toMatchObject({ code: 'REVIEW_FORBIDDEN' });
  });
});

describe('toggleHelpfulVote', () => {
  it('toggles a helpful vote', async () => {
    const { deps, votes } = setup();

    const first = await toggleHelpfulVote(deps, { reviewId: 'review-1', userId: 'user-2' });

    expect(first).toEqual({ helpful: true, helpfulCount: 1 });
    expect(votes.has('review-1:user-2')).toBe(true);

    const second = await toggleHelpfulVote(deps, { reviewId: 'review-1', userId: 'user-2' });

    expect(second).toEqual({ helpful: false, helpfulCount: 0 });
  });

  it('forbids voting on the own review', async () => {
    const { deps } = setup();

    await expect(
      toggleHelpfulVote(deps, { reviewId: 'review-1', userId: 'user-1' }),
    ).rejects.toMatchObject({ code: 'REVIEW_FORBIDDEN' });
  });
});

describe('moderation and replies', () => {
  it('hides a review', async () => {
    const { deps } = setup();

    const review = await moderateReview(deps, { reviewId: 'review-1', status: 'HIDDEN' });

    expect(review.status).toBe('HIDDEN');
  });

  it('creates, updates and deletes a store reply', async () => {
    const { deps, reviews } = setup();

    const reply = await upsertStoreReply(deps, {
      reviewId: 'review-1',
      authorId: 'admin-1',
      content: 'Obrigado pela avaliação!',
    });

    expect(reply.content).toBe('Obrigado pela avaliação!');
    expect(reviews.get('review-1')?.reply?.content).toBe('Obrigado pela avaliação!');

    await deleteStoreReply(deps, { reviewId: 'review-1' });

    expect(reviews.get('review-1')?.reply).toBeNull();
  });

  it('deletes a review as admin', async () => {
    const { deps, reviews } = setup();

    await deleteReviewAsAdmin(deps, { reviewId: 'review-1' });

    expect(reviews.has('review-1')).toBe(false);
  });
});
