'use server';

import { requireSession } from '@/lib/auth-guard';
import {
  createCheckoutSession as createCheckoutSessionImpl,
  type CreateCheckoutSessionInput,
} from '@/lib/checkout';

export async function createCheckoutSession(data: CreateCheckoutSessionInput) {
  await requireSession();

  return createCheckoutSessionImpl(data);
}
