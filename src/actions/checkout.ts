'use server';

import {
  createCheckoutSession as createCheckoutSessionImpl,
  type CreateCheckoutSessionInput,
} from '@/lib/checkout';

export async function createCheckoutSession(data: CreateCheckoutSessionInput) {
  return createCheckoutSessionImpl(data);
}
