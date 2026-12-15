export type CheckoutSessionWebhookData = {
  sessionId: string;
  orderId?: string;
  paymentIntentId?: string;
  paymentStatus: string;
  status: string;
};

export type PaymentIntentWebhookData = {
  paymentIntentId: string;
  orderId?: string;
};

export type StripeWebhookEvent = {
  id: string;
  type: string;
  session?: CheckoutSessionWebhookData;
  paymentIntent?: PaymentIntentWebhookData;
};

export type WebhookTargetStatus = 'PAID' | 'FAILED' | 'CANCELED';

export type ResolvedWebhookAction =
  { kind: 'transition'; target: WebhookTargetStatus } | { kind: 'ignore'; reason: string };

/**
 * Translates Stripe event types into order transitions. Checkout sessions for
 * Pix/async methods complete while still unpaid, so only `paid` sessions (or
 * `async_payment_succeeded`) confirm payment.
 */
export function resolveWebhookAction(event: StripeWebhookEvent): ResolvedWebhookAction {
  switch (event.type) {
    case 'checkout.session.completed':
      if (event.session?.paymentStatus !== 'paid') {
        return { kind: 'ignore', reason: 'session_not_paid' };
      }
      return { kind: 'transition', target: 'PAID' };
    case 'checkout.session.async_payment_succeeded':
    case 'payment_intent.succeeded':
      return { kind: 'transition', target: 'PAID' };
    case 'checkout.session.async_payment_failed':
    case 'payment_intent.payment_failed':
      return { kind: 'transition', target: 'FAILED' };
    case 'checkout.session.expired':
      return { kind: 'transition', target: 'CANCELED' };
    default:
      return { kind: 'ignore', reason: 'unsupported_event' };
  }
}
