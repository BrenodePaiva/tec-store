import 'server-only';

import { prisma } from '@/lib/prisma';
import { stripe } from '@/lib/stripe';

async function getOrCreateStripeProduct(
  productId: string,
  name: string,
  description: string | null,
) {
  // Busca Product existente no Stripe pelo metadata
  const existing = await stripe.products.search({
    query: `metadata['productId']:'${productId}'`,
    limit: 1,
  });

  if (existing.data.length > 0) {
    const stripeProduct = existing.data[0];

    // Mantém nome e descrição sincronizados após edições no catálogo.
    if (
      stripeProduct.name !== name ||
      (stripeProduct.description ?? null) !== (description ?? null)
    ) {
      return stripe.products.update(stripeProduct.id, {
        name,
        description: description ?? '',
      });
    }

    return stripeProduct;
  }

  // Cria novo Product no Stripe
  return stripe.products.create({
    name,
    description: description ?? undefined,
    metadata: { productId },
  });
}

/**
 * Deactivates the Stripe Prices and archives the Product after it is deleted
 * from the catalog. Archiving preserves payment history instead of deleting
 * the object, and a missing Product is treated as already archived.
 */
export async function archiveProductInStripe(productId: string) {
  const existing = await stripe.products.search({
    query: `metadata['productId']:'${productId}'`,
    limit: 1,
  });

  const stripeProduct = existing.data[0];

  if (!stripeProduct) {
    return { archived: false, reason: 'not_found' as const };
  }

  const prices = await stripe.prices
    .list({ product: stripeProduct.id, active: true, limit: 100 })
    .autoPagingToArray({ limit: 1000 });

  await Promise.all(prices.map((price) => stripe.prices.update(price.id, { active: false })));

  if (stripeProduct.active) {
    await stripe.products.update(stripeProduct.id, { active: false });
  }

  return { archived: true, reason: 'archived' as const };
}

export async function syncProductToStripe(productId: string) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
  });
  if (!product) throw new Error('Produto não encontrado');

  const priceInCents = Math.round(Number(product.basePrice) * 100);

  // Busca ou cria Product no Stripe
  const stripeProduct = await getOrCreateStripeProduct(
    product.id,
    product.name,
    product.description,
  );

  // Se já tem stripePriceId, verifica se o preço mudou
  if (product.stripePriceId) {
    const existingPrice = await stripe.prices.retrieve(product.stripePriceId);

    // Se o preço não mudou, pula
    if (existingPrice.unit_amount === priceInCents && existingPrice.active) {
      return { stripePriceId: product.stripePriceId, skipped: true, reason: 'price_unchanged' };
    }

    // Preço mudou: desativa o Price antigo e cria novo
    await stripe.prices.update(product.stripePriceId, { active: false });
  }

  // Cria novo Price no Stripe (preço cheio, sem desconto)
  const stripePrice = await stripe.prices.create({
    product: stripeProduct.id,
    unit_amount: priceInCents,
    currency: 'brl',
    metadata: { productId: product.id },
  });

  // Atualiza o priceId no banco
  await prisma.product.update({
    where: { id: productId },
    data: { stripePriceId: stripePrice.id },
  });

  return {
    stripePriceId: stripePrice.id,
    skipped: false,
    reason: product.stripePriceId ? 'price_updated' : 'created',
  };
}

export async function syncAllProductsToStripe() {
  const products = await prisma.product.findMany({
    where: { isActive: true },
  });

  const results = [];
  for (const product of products) {
    const result = await syncProductToStripe(product.id);
    results.push({ productId: product.id, name: product.name, ...result });
  }

  return results;
}
