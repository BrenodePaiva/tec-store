export type DomainErrorCode =
  | 'SLUG_TAKEN'
  | 'CATEGORY_NOT_FOUND'
  | 'CATEGORY_HAS_PRODUCTS'
  | 'PRODUCT_NOT_FOUND'
  | 'INVALID_PRODUCT_DATA'
  | 'IMAGE_NOT_MANAGED'
  | 'REVIEW_PURCHASE_REQUIRED'
  | 'REVIEW_INVALID_DATA'
  | 'REVIEW_NOT_FOUND'
  | 'REVIEW_FORBIDDEN'
  | 'REVIEW_REPLY_NOT_FOUND'
  | 'CHECKOUT_EMPTY'
  | 'CHECKOUT_INVALID_ITEMS'
  | 'PRODUCT_UNAVAILABLE'
  | 'INSUFFICIENT_STOCK'
  | 'CHECKOUT_SESSION_FAILED';

/**
 * Expected business failures. Infrastructure adapters translate provider errors
 * (e.g. Prisma `P2002`) into these codes so the domain never depends on them.
 */
export class DomainError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}

export const isDomainError = (error: unknown): error is DomainError => error instanceof DomainError;
