import { NextRequest, NextResponse } from 'next/server';

import type Stripe from 'stripe';

import { stripe } from '@/lib/stripe';
import { handleStripeEvent } from '@/modules/orders';

function getWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  if (!secret) {
    throw new Error('STRIPE_WEBHOOK_SECRET is not set');
  }

  return secret;
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature');

  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, getWebhookSecret());
  } catch (error) {
    console.error('[webhook] signature verification failed', error);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const startedAt = Date.now();

  try {
    const result = await handleStripeEvent(event);

    console.info('[webhook] event handled', {
      eventId: event.id,
      eventType: event.type,
      outcome: result.outcome,
      orderId: result.orderId,
      durationMs: Date.now() - startedAt,
    });

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('[webhook] handler failed', {
      eventId: event.id,
      eventType: event.type,
      error,
    });

    return NextResponse.json({ error: 'Handler failed' }, { status: 500 });
  }
}
