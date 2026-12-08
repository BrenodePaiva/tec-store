import 'server-only';

import { headers } from 'next/headers';

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { stripe } from '@/lib/stripe';

export type CreateCheckoutSessionInput = {
  items: Array<{ productId: string; quantity: number }>;
  successUrl: string;
  cancelUrl: string;
};

async function getOrCreateStripeCustomer(userId: string, email: string) {
  const existing = await prisma.stripeCustomer.findUnique({ where: { userId } });
  if (existing) return existing.stripeCustomerId;

  const customer = await stripe.customers.create({
    email,
    metadata: { userId },
  });

  await prisma.stripeCustomer.create({
    data: { userId, stripeCustomerId: customer.id },
  });

  return customer.id;
}

export async function createCheckoutSession(data: CreateCheckoutSessionInput) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) throw new Error('Unauthorized');

  const customerId = await getOrCreateStripeCustomer(session.user.id, session.user.email);

  // Busca produtos no Prisma (preço base + desconto)
  const productIds = data.items.map((item) => item.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isActive: true },
    include: { images: true },
  });

  const productMap = new Map(products.map((p) => [p.id, p]));

  // Monta line_items: price (sem desconto) ou price_data (com desconto)
  const lineItems = data.items.map((item) => {
    const product = productMap.get(item.productId);
    if (!product) throw new Error(`Produto não encontrado: ${item.productId}`);

    const hasDiscount = product.discountPercentage > 0;

    if (hasDiscount) {
      const finalPrice = Number(product.basePrice) * (1 - product.discountPercentage / 100);
      return {
        price_data: {
          currency: 'brl',
          product_data: { name: product.name },
          unit_amount: Math.round(finalPrice * 100),
        },
        quantity: item.quantity,
      };
    }

    if (!product.stripePriceId) {
      throw new Error(`Produto sem priceId no Stripe: ${product.name}`);
    }

    return {
      price: product.stripePriceId,
      quantity: item.quantity,
    };
  });

  // Monta itens enriquecidos com preço unitário e desconto no momento da compra.
  // Os campos de produto são snapshots: o histórico sobrevive à edição/exclusão.
  const orderItems = data.items.map((item) => {
    const product = productMap.get(item.productId)!;
    const finalPrice = Number(product.basePrice) * (1 - product.discountPercentage / 100);
    const unitPrice = Math.round(finalPrice * 100);
    const primaryImage = product.images.find((image) => image.isPrimary) ?? product.images[0];

    return {
      productId: item.productId,
      productName: product.name,
      productSlug: product.slug,
      productImageUrl: primaryImage?.imageUrl ?? null,
      quantity: item.quantity,
      unitPrice,
      discountPercentage: product.discountPercentage,
      subtotal: unitPrice * item.quantity,
    };
  });

  // Calcula total para o Order
  const totalAmount = orderItems.reduce((sum, item) => sum + item.subtotal, 0);

  const order = await prisma.order.create({
    data: {
      userId: session.user.id,
      stripeCustomerId: customerId,
      amount: totalAmount,
      currency: 'brl',
      status: 'PENDING',
      orderItems: { create: orderItems },
    },
  });

  const stripeSession = await stripe.checkout.sessions.create({
    customer: customerId,
    allowed_payment_method_types: ['card', 'pix'],
    mode: 'payment',
    line_items: lineItems,
    success_url: data.successUrl,
    cancel_url: data.cancelUrl,
    metadata: {
      orderId: order.id,
      userId: session.user.id,
    },
    // Propaga o orderId ao PaymentIntent para que os eventos
    // `payment_intent.*` consigam localizar o pedido com segurança.
    payment_intent_data: {
      metadata: {
        orderId: order.id,
        userId: session.user.id,
      },
    },
  });

  await prisma.order.update({
    where: { id: order.id },
    data: { stripeSessionId: stripeSession.id },
  });

  return { sessionId: stripeSession.id, url: stripeSession.url };
}
