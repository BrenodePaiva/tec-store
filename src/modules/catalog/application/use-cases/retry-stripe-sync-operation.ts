import type { StripeSyncOutboxEntry } from '../ports/stripe-sync-outbox-repository';

import {
  processStripeSyncOutbox,
  type ProcessStripeSyncOutboxDeps,
  type StripeSyncOutboxSummary,
} from './process-stripe-sync-outbox';

export type RetryStripeSyncResult =
  | { retried: false; reason: 'not_found' }
  | { retried: true; entry: StripeSyncOutboxEntry; summary: StripeSyncOutboxSummary };

export async function retryStripeSyncOperation(
  deps: ProcessStripeSyncOutboxDeps,
  id: string,
): Promise<RetryStripeSyncResult> {
  const now = deps.now?.() ?? new Date();
  const entry = await deps.outboxRepository.findById(id);

  if (!entry) {
    return { retried: false, reason: 'not_found' };
  }

  const reset = await deps.outboxRepository.resetForRetry(id, now);

  if (!reset) {
    return { retried: false, reason: 'not_found' };
  }

  const summary = await processStripeSyncOutbox(deps, {
    productId: entry.productId,
    now,
  });

  return { retried: true, entry, summary };
}
