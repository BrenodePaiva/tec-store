import type Stripe from 'stripe';

import type { StripeWebhookEvent } from '@/modules/orders/domain';

function getPaymentIntentId(
  paymentIntent: string | Stripe.PaymentIntent | null,
): string | undefined {
  if (!paymentIntent) return undefined;
  return typeof paymentIntent === 'string' ? paymentIntent : paymentIntent.id;
}

function toSessionData(session: Stripe.Checkout.Session) {
  return {
    sessionId: session.id,
    ...(session.metadata?.orderId ? { orderId: session.metadata.orderId } : {}),
    ...(getPaymentIntentId(session.payment_intent)
      ? { paymentIntentId: getPaymentIntentId(session.payment_intent) }
      : {}),
    paymentStatus: session.payment_status,
    status: session.status ?? 'unknown',
  };
}

function toPaymentIntentData(paymentIntent: Stripe.PaymentIntent) {
  return {
    paymentIntentId: paymentIntent.id,
    ...(paymentIntent.metadata?.orderId ? { orderId: paymentIntent.metadata.orderId } : {}),
  };
}

export function mapStripeEventToWebhookEvent(event: Stripe.Event): StripeWebhookEvent {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
    case 'checkout.session.async_payment_failed':
    case 'checkout.session.expired':
      return {
        id: event.id,
        type: event.type,
        session: toSessionData(event.data.object as Stripe.Checkout.Session),
      };
    case 'payment_intent.succeeded':
    case 'payment_intent.payment_failed':
      return {
        id: event.id,
        type: event.type,
        paymentIntent: toPaymentIntentData(event.data.object as Stripe.PaymentIntent),
      };
    default:
      return { id: event.id, type: event.type };
  }
}
