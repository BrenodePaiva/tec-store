import 'server-only';

import { stripe } from '@/lib/stripe';

import type {
  CheckoutSessionStatusGateway,
  ExternalOrderStatus,
} from '../../application/ports/checkout-session-status-gateway';

export const stripeCheckoutSessionStatusGateway: CheckoutSessionStatusGateway = {
  async getSessionStatus(sessionId): Promise<ExternalOrderStatus | null> {
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status === 'paid') {
      return 'PAID';
    }

    if (session.status === 'expired') {
      return 'CANCELED';
    }

    return null;
  },
};
