import 'server-only';

import type Stripe from 'stripe';

import { stripe } from '@/lib/stripe';

import type {
  CheckoutSessionGateway,
  CheckoutSessionLineItem,
  CreateCheckoutSessionGatewayInput,
} from '../../application/ports/checkout-session-gateway';

function toStripeLineItem(
  line: CheckoutSessionLineItem,
): Stripe.Checkout.SessionCreateParams.LineItem {
  if (line.discountPercentage <= 0 && line.stripePriceId) {
    return {
      price: line.stripePriceId,
      quantity: line.quantity,
    };
  }

  return {
    price_data: {
      currency: 'brl',
      product_data: { name: line.productName },
      unit_amount: line.unitPrice.amount,
    },
    quantity: line.quantity,
  };
}

export const stripeCheckoutSessionGateway: CheckoutSessionGateway = {
  async createCustomer({ email, userId }) {
    const customer = await stripe.customers.create({
      email,
      metadata: { userId },
    });

    return { id: customer.id };
  },

  async createSession(input: CreateCheckoutSessionGatewayInput) {
    const session = await stripe.checkout.sessions.create({
      customer: input.customerId,
      allowed_payment_method_types: ['card', 'pix'],
      mode: 'payment',
      line_items: input.lineItems.map(toStripeLineItem),
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      metadata: {
        orderId: input.orderId,
        userId: input.userId,
      },
      payment_intent_data: {
        metadata: {
          orderId: input.orderId,
          userId: input.userId,
        },
      },
    });

    return { id: session.id, url: session.url };
  },
};
