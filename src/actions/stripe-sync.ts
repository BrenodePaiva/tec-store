'use server';

import {
  syncAllProductsToStripe as syncAllProductsToStripeImpl,
  syncProductToStripe as syncProductToStripeImpl,
} from '@/lib/stripe-sync';

export async function syncProductToStripe(productId: string) {
  return syncProductToStripeImpl(productId);
}

export async function syncAllProductsToStripe() {
  return syncAllProductsToStripeImpl();
}
