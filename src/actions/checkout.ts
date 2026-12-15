'use server';

import { z } from 'zod';

import { requireSession } from '@/lib/auth-guard';
import { logger } from '@/lib/logger';
import {
  MAX_CHECKOUT_ITEM_QUANTITY,
  MAX_CHECKOUT_ITEMS,
  createCheckoutSession as createCheckoutSessionUseCase,
} from '@/modules/checkout';
import { isDomainError } from '@/shared/domain/errors';

const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.uuid(),
        quantity: z.number().int().min(1).max(MAX_CHECKOUT_ITEM_QUANTITY),
      }),
    )
    .min(1)
    .max(MAX_CHECKOUT_ITEMS)
    .refine(
      (items) => new Set(items.map((item) => item.productId)).size === items.length,
      'Produtos duplicados no carrinho.',
    ),
  idempotencyKey: z.uuid(),
});

export type CreateCheckoutSessionActionInput = z.input<typeof checkoutSchema>;

export type CreateCheckoutSessionActionResult =
  { url: string; sessionId: string } | { error: string };

const INVALID_CHECKOUT_MESSAGE =
  'Não foi possível validar o carrinho. Atualize a página e tente novamente.';
const GENERIC_CHECKOUT_ERROR_MESSAGE =
  'Não foi possível iniciar o checkout. Tente novamente em instantes.';

export async function createCheckoutSession(
  data: unknown,
): Promise<CreateCheckoutSessionActionResult> {
  let session: Awaited<ReturnType<typeof requireSession>>;

  try {
    session = await requireSession();
  } catch {
    return { error: 'Entre na sua conta para finalizar a compra.' };
  }

  const parsed = checkoutSchema.safeParse(data);

  if (!parsed.success) {
    return { error: INVALID_CHECKOUT_MESSAGE };
  }

  try {
    return await createCheckoutSessionUseCase({
      userId: session.user.id,
      userEmail: session.user.email,
      items: parsed.data.items,
      idempotencyKey: parsed.data.idempotencyKey,
    });
  } catch (error) {
    if (isDomainError(error)) {
      return { error: error.message };
    }

    logger.with({ flow: 'checkout' }).error('action failed to create checkout session', {
      error,
    });

    return { error: GENERIC_CHECKOUT_ERROR_MESSAGE };
  }
}
