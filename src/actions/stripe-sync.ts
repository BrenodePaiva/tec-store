'use server';

import { z } from 'zod';

import { requireAdmin } from '@/lib/auth-guard';
import { logger } from '@/lib/logger';
import {
  drainStripeSyncOutbox,
  processStripeSyncOutbox,
  requestAllActiveProductsStripeSync,
  requestProductStripeSync,
  retryStripeSyncOperation as retryStripeSyncOperationUseCase,
  type StripeSyncOutboxSummary,
} from '@/modules/catalog';
import { isDomainError } from '@/shared/domain/errors';

export type StripeSyncResult<T> = { success: true; data: T } | { success: false; message: string };

export type SyncProductStripeData = {
  summary: StripeSyncOutboxSummary;
};

export type SyncAllProductsStripeData = {
  enqueued: number;
  summary: StripeSyncOutboxSummary;
};

export async function syncProductToStripe(
  productId: string,
): Promise<StripeSyncResult<SyncProductStripeData>> {
  await requireAdmin();

  const parsedId = z.uuid().safeParse(productId);

  if (!parsedId.success) {
    return { success: false, message: 'Produto inválido. Atualize a página e tente novamente.' };
  }

  try {
    await requestProductStripeSync(parsedId.data);
    const summary = await processStripeSyncOutbox({ productId: parsedId.data });

    if (summary.failed > 0) {
      return {
        success: false,
        message:
          'Não foi possível sincronizar o produto com o Stripe. A operação ficou na fila e será repetida automaticamente.',
      };
    }

    return { success: true, data: { summary } };
  } catch (error) {
    if (isDomainError(error) && error.code === 'PRODUCT_NOT_FOUND') {
      return { success: false, message: error.message };
    }

    logger.with({ flow: 'stripe-sync' }).error('failed to sync product', {
      productId: parsedId.data,
      error,
    });

    return { success: false, message: 'Não foi possível sincronizar o produto com o Stripe.' };
  }
}

export async function syncAllProductsToStripe(): Promise<
  StripeSyncResult<SyncAllProductsStripeData>
> {
  await requireAdmin();

  try {
    const entries = await requestAllActiveProductsStripeSync();
    const summary = await drainStripeSyncOutbox();

    if (summary.failed > 0) {
      return {
        success: false,
        message:
          'Alguns produtos não foram sincronizados com o Stripe. As operações ficaram na fila e serão repetidas automaticamente.',
      };
    }

    return { success: true, data: { enqueued: entries.length, summary } };
  } catch (error) {
    logger.with({ flow: 'stripe-sync' }).error('failed to sync all products', { error });

    return { success: false, message: 'Não foi possível sincronizar os produtos com o Stripe.' };
  }
}

export type RetryStripeSyncResult = { success: boolean; message: string };

export async function retryStripeSyncOperation(id: string): Promise<RetryStripeSyncResult> {
  await requireAdmin();

  const parsedId = z.uuid().safeParse(id);

  if (!parsedId.success) {
    return {
      success: false,
      message: 'Operação de sincronização inválida. Atualize a página e tente novamente.',
    };
  }

  try {
    const result = await retryStripeSyncOperationUseCase(parsedId.data);

    if (!result.retried) {
      return { success: false, message: 'Operação de sincronização não encontrada.' };
    }

    if (result.summary.failed > 0) {
      return {
        success: false,
        message: 'A sincronização falhou novamente. Verifique a configuração do Stripe.',
      };
    }

    return { success: true, message: 'Sincronização com o Stripe concluída.' };
  } catch (error) {
    logger.with({ flow: 'stripe-sync' }).error('failed to retry outbox operation', {
      outboxId: parsedId.data,
      error,
    });

    return { success: false, message: 'Não foi possível reprocessar a sincronização.' };
  }
}
