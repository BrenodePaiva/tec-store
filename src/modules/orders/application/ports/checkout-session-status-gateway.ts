export type ExternalOrderStatus = 'PAID' | 'CANCELED';

/**
 * Read-side Stripe port used to reconcile orders when a webhook delivery was
 * missed. Implementations translate provider payloads into order statuses.
 */
export interface CheckoutSessionStatusGateway {
  getSessionStatus(sessionId: string): Promise<ExternalOrderStatus | null>;
}
