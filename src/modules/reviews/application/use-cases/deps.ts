import type { PurchaseVerifier } from '../ports/purchase-verifier';
import type { ReviewRepository } from '../ports/review-repository';

export type ReviewUseCaseDeps = {
  reviewRepository: ReviewRepository;
  purchaseVerifier: PurchaseVerifier;
};
