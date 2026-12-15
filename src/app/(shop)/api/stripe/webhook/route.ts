import { NextRequest, NextResponse } from 'next/server';

import type Stripe from 'stripe';

import { getServerEnv } from '@/lib/env';
import { logger } from '@/lib/logger';
import { stripe } from '@/lib/stripe';
import { handleStripeEvent } from '@/modules/orders';

export async function POST(req: NextRequest) {
  const log = logger.with({ flow: 'webhook' });
  const body = await req.text();
  const signature = req.headers.get('stripe-signature');

  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, getServerEnv().STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    log.warn('signature verification failed', { error });
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const startedAt = Date.now();

  try {
    const result = await handleStripeEvent(event);

    log.info('event handled', {
      eventId: event.id,
      eventType: event.type,
      outcome: result.outcome,
      ...(result.orderId ? { orderId: result.orderId } : {}),
      durationMs: Date.now() - startedAt,
    });

    return NextResponse.json({ received: true });
  } catch (error) {
    log.error('handler failed', {
      eventId: event.id,
      eventType: event.type,
      error,
    });

    return NextResponse.json({ error: 'Handler failed' }, { status: 500 });
  }
}
