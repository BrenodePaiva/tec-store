import { NextRequest, NextResponse } from 'next/server';

import Stripe from 'stripe';

import { prisma } from '@/lib/prisma';
import { stripe } from '@/lib/stripe';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature')!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      }
      case 'checkout.session.async_payment_succeeded': {
        await handleCheckoutPaid(event.data.object as Stripe.Checkout.Session);
        break;
      }
      case 'checkout.session.async_payment_failed': {
        await handleCheckoutFailed(event.data.object as Stripe.Checkout.Session);
        break;
      }
      case 'checkout.session.expired': {
        await handleCheckoutExpired(event.data.object as Stripe.Checkout.Session);
        break;
      }
      case 'payment_intent.succeeded': {
        await handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent);
        break;
      }
      case 'payment_intent.payment_failed': {
        await handlePaymentFailed(event.data.object as Stripe.PaymentIntent);
        break;
      }
    }
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('Webhook handler error:', err);
    return NextResponse.json({ error: 'Handler failed' }, { status: 500 });
  }
}

function getOrderId(metadata: Stripe.Metadata | null): string | undefined {
  return metadata?.orderId ?? undefined;
}

function getPaymentIntentId(
  paymentIntent: string | Stripe.PaymentIntent | null,
): string | undefined {
  if (!paymentIntent) return undefined;
  return typeof paymentIntent === 'string' ? paymentIntent : paymentIntent.id;
}

async function markOrderPaid(orderId: string, paymentIntentId?: string) {
  await prisma.order.updateMany({
    where: { id: orderId, status: { not: 'PAID' } },
    data: {
      status: 'PAID',
      ...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
    },
  });
}

async function markOrderFailed(orderId: string) {
  await prisma.order.updateMany({
    where: { id: orderId, status: { not: 'PAID' } },
    data: { status: 'FAILED' },
  });
}

/**
 * No Pix (e outros métodos assíncronos) a sessão é concluída antes da confirmação
 * do pagamento (`payment_status: 'unpaid'`). O status só deve mudar quando o
 * Stripe confirmar o pagamento — via `checkout.session.async_payment_succeeded`.
 */
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  if (session.payment_status !== 'paid') return;
  await handleCheckoutPaid(session);
}

async function handleCheckoutPaid(session: Stripe.Checkout.Session) {
  const orderId = getOrderId(session.metadata);
  if (!orderId) return;

  await markOrderPaid(orderId, getPaymentIntentId(session.payment_intent));
}

async function handleCheckoutFailed(session: Stripe.Checkout.Session) {
  const orderId = getOrderId(session.metadata);
  if (!orderId) return;

  await markOrderFailed(orderId);
}

async function handleCheckoutExpired(session: Stripe.Checkout.Session) {
  const orderId = getOrderId(session.metadata);
  if (!orderId) return;

  await prisma.order.updateMany({
    where: { id: orderId, status: 'PENDING' },
    data: { status: 'CANCELED' },
  });
}

async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const orderId = getOrderId(paymentIntent.metadata);
  if (orderId) {
    await markOrderPaid(orderId, paymentIntent.id);
    return;
  }

  // Fallback: pedidos criados antes do `orderId` ser propagado ao PaymentIntent.
  await prisma.order.updateMany({
    where: { stripePaymentIntentId: paymentIntent.id, status: { not: 'PAID' } },
    data: { status: 'PAID' },
  });
}

async function handlePaymentFailed(paymentIntent: Stripe.PaymentIntent) {
  const orderId = getOrderId(paymentIntent.metadata);
  if (orderId) {
    await markOrderFailed(orderId);
    return;
  }

  await prisma.order.updateMany({
    where: { stripePaymentIntentId: paymentIntent.id, status: { not: 'PAID' } },
    data: { status: 'FAILED' },
  });
}
