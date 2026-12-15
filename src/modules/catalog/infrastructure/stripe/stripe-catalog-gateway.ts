import 'server-only';

import { stripe } from '@/lib/stripe';

import type {
  StripeCatalogGateway,
  StripeProductArchiveResult,
  StripeProductSyncInput,
  StripeProductSyncResult,
} from '../../application/ports/stripe-catalog-gateway';

async function getOrCreateStripeProduct(input: StripeProductSyncInput) {
  const existing = await stripe.products.search({
    query: `metadata['productId']:'${input.productId}'`,
    limit: 1,
  });

  if (existing.data.length > 0) {
    const stripeProduct = existing.data[0];

    if (
      stripeProduct.name !== input.name ||
      (stripeProduct.description ?? null) !== (input.description ?? null)
    ) {
      return stripe.products.update(stripeProduct.id, {
        name: input.name,
        description: input.description ?? '',
      });
    }

    return stripeProduct;
  }

  return stripe.products.create({
    name: input.name,
    description: input.description ?? undefined,
    metadata: { productId: input.productId },
  });
}

export const stripeCatalogGateway: StripeCatalogGateway = {
  async syncProduct(input): Promise<StripeProductSyncResult> {
    const stripeProduct = await getOrCreateStripeProduct(input);
    // Prices are stored as integer cents in the domain; no float conversion.
    const priceInCents = input.basePrice.amount;

    if (input.stripePriceId) {
      const existingPrice = await stripe.prices.retrieve(input.stripePriceId);

      if (existingPrice.unit_amount === priceInCents && existingPrice.active) {
        return {
          stripePriceId: input.stripePriceId,
          skipped: true,
          reason: 'price_unchanged',
        };
      }

      await stripe.prices.update(input.stripePriceId, { active: false });
    }

    const stripePrice = await stripe.prices.create({
      product: stripeProduct.id,
      unit_amount: priceInCents,
      currency: 'brl',
      metadata: { productId: input.productId },
    });

    return {
      stripePriceId: stripePrice.id,
      skipped: false,
      reason: input.stripePriceId ? 'price_updated' : 'created',
    };
  },

  async archiveProduct(productId): Promise<StripeProductArchiveResult> {
    const existing = await stripe.products.search({
      query: `metadata['productId']:'${productId}'`,
      limit: 1,
    });

    const stripeProduct = existing.data[0];

    if (!stripeProduct) {
      return { archived: false, reason: 'not_found' };
    }

    const prices = await stripe.prices
      .list({ product: stripeProduct.id, active: true, limit: 100 })
      .autoPagingToArray({ limit: 1000 });

    await Promise.all(prices.map((price) => stripe.prices.update(price.id, { active: false })));

    if (stripeProduct.active) {
      await stripe.products.update(stripeProduct.id, { active: false });
    }

    return { archived: true, reason: 'archived' };
  },
};
