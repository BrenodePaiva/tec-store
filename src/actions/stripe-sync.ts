'use server';

import { z } from 'zod';

import { requireAdmin } from '@/lib/auth-guard';
import {
  syncAllProductsToStripe as syncAllProductsToStripeImpl,
  syncProductToStripe as syncProductToStripeImpl,
} from '@/lib/stripe-sync';

export type StripeSyncResult<T> = { success: true; data: T } | { success: false; message: string };

export async function syncProductToStripe(
  productId: string,
): Promise<StripeSyncResult<Awaited<ReturnType<typeof syncProductToStripeImpl>>>> {
  await requireAdmin();

  const parsedId = z.uuid().safeParse(productId);

  if (!parsedId.success) {
    return { success: false, message: 'Produto inválido. Atualize a página e tente novamente.' };
  }

  try {
    return { success: true, data: await syncProductToStripeImpl(parsedId.data) };
  } catch (error) {
    console.error('[stripe-sync] failed to sync product', { productId: parsedId.data, error });

    return { success: false, message: 'Não foi possível sincronizar o produto com o Stripe.' };
  }
}

export async function syncAllProductsToStripe(): Promise<
  StripeSyncResult<Awaited<ReturnType<typeof syncAllProductsToStripeImpl>>>
> {
  await requireAdmin();

  try {
    return { success: true, data: await syncAllProductsToStripeImpl() };
  } catch (error) {
    console.error('[stripe-sync] failed to sync all products', error);

    return { success: false, message: 'Não foi possível sincronizar os produtos com o Stripe.' };
  }
}
