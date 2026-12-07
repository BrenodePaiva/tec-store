import type { PurchaseVerifier } from '../ports/purchase-verifier';
import type { ReviewRepository } from '../ports/review-repository';

export type ReviewQueryDeps = {
  reviewRepository: ReviewRepository;
  purchaseVerifier: PurchaseVerifier;
};
