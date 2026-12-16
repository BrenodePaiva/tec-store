import { silentLogger, type Logger } from '@/shared/ports/logger';

import type { ProductRepository } from '../ports/product-repository';
import type { StripeCatalogGateway } from '../ports/stripe-catalog-gateway';
import type {
  StripeSyncOutboxEntry,
  StripeSyncOutboxRepository,
} from '../ports/stripe-sync-outbox-repository';

export const STRIPE_SYNC_BATCH_SIZE = 20;
export const STRIPE_SYNC_MAX_ATTEMPTS = 5;
export const STRIPE_SYNC_RETRY_BASE_MS = 60_000;
export const STRIPE_SYNC_RETRY_MAX_MS = 60 * 60 * 1000;

export type ProcessStripeSyncOutboxDeps = {
  outboxRepository: StripeSyncOutboxRepository;
  productRepository: Pick<ProductRepository, 'findById' | 'updateStripePriceId'>;
  stripeGateway: StripeCatalogGateway;
  logger?: Logger;
  now?: () => Date;
  maxAttempts?: number;
};

export type ProcessStripeSyncOutboxOptions = {
  limit?: number;
  productId?: string;
  now?: Date;
};

export type StripeSyncOutboxSummary = {
  processed: number;
  succeeded: number;
  failed: number;
  items: Array<{ id: string; productId: string; operation: 'SYNC' | 'ARCHIVE'; ok: boolean }>;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function retryDelayMs(attempts: number): number {
  const exponent = Math.max(0, attempts - 1);
  return Math.min(STRIPE_SYNC_RETRY_MAX_MS, STRIPE_SYNC_RETRY_BASE_MS * 2 ** exponent);
}

async function processEntry(
  deps: ProcessStripeSyncOutboxDeps,
  entry: StripeSyncOutboxEntry,
  now: Date,
  maxAttempts: number,
): Promise<boolean> {
  const logger = deps.logger ?? silentLogger;

  try {
    if (entry.operation === 'SYNC') {
      const product = await deps.productRepository.findById(entry.productId);

      if (product) {
        const result = await deps.stripeGateway.syncProduct({
          productId: product.id,
          name: product.name,
          description: product.description,
          basePrice: product.basePrice,
          stripePriceId: product.stripePriceId,
        });

        if (result.stripePriceId !== product.stripePriceId) {
          await deps.productRepository.updateStripePriceId(product.id, result.stripePriceId);
        }
      }
    } else {
      await deps.stripeGateway.archiveProduct(entry.productId);
    }

    await deps.outboxRepository.markDone(entry.id);

    return true;
  } catch (error) {
    const attempts = entry.attempts + 1;
    const status = attempts >= maxAttempts ? 'FAILED' : 'PENDING';
    const nextAttemptAt = new Date(now.getTime() + retryDelayMs(attempts));

    logger.error('[catalog] stripe sync outbox operation failed', {
      outboxId: entry.id,
      productId: entry.productId,
      operation: entry.operation,
      attempts,
      error: errorMessage(error),
    });

    await deps.outboxRepository.markRetry({
      id: entry.id,
      status,
      attempts,
      lastError: errorMessage(error).slice(0, 500),
      nextAttemptAt,
    });

    return false;
  }
}

/**
 * Drains due Stripe catalog sync operations from the database outbox. Failures
 * are persisted with exponential backoff and can be retried by the cron job or
 * manually from the admin dashboard.
 */
export async function processStripeSyncOutbox(
  deps: ProcessStripeSyncOutboxDeps,
  options: ProcessStripeSyncOutboxOptions = {},
): Promise<StripeSyncOutboxSummary> {
  const now = options.now ?? deps.now?.() ?? new Date();
  const maxAttempts = deps.maxAttempts ?? STRIPE_SYNC_MAX_ATTEMPTS;
  const limit = Math.max(1, options.limit ?? STRIPE_SYNC_BATCH_SIZE);
  const due = await deps.outboxRepository.findDue({
    now,
    limit,
    ...(options.productId ? { productId: options.productId } : {}),
  });

  const summary: StripeSyncOutboxSummary = {
    processed: 0,
    succeeded: 0,
    failed: 0,
    items: [],
  };

  for (const entry of due) {
    const ok = await processEntry(deps, entry, now, maxAttempts);

    summary.processed += 1;
    if (ok) summary.succeeded += 1;
    else summary.failed += 1;
    summary.items.push({
      id: entry.id,
      productId: entry.productId,
      operation: entry.operation,
      ok,
    });
  }

  return summary;
}

export const STRIPE_SYNC_DRAIN_MAX_BATCHES = 100;

/** Processes due operations in batches until the queue has no due items. */
export async function drainStripeSyncOutbox(
  deps: ProcessStripeSyncOutboxDeps,
  options: ProcessStripeSyncOutboxOptions = {},
): Promise<StripeSyncOutboxSummary> {
  const total: StripeSyncOutboxSummary = { processed: 0, succeeded: 0, failed: 0, items: [] };

  for (let batch = 0; batch < STRIPE_SYNC_DRAIN_MAX_BATCHES; batch += 1) {
    const summary = await processStripeSyncOutbox(deps, options);

    total.processed += summary.processed;
    total.succeeded += summary.succeeded;
    total.failed += summary.failed;
    total.items.push(...summary.items);

    if (summary.processed === 0) break;
  }

  return total;
}
