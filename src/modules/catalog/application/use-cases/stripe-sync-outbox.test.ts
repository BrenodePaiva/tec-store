import { describe, expect, it, vi } from 'vitest';

import { money } from '@/shared/domain/money';

import type {
  StripeProductSyncInput,
  StripeProductSyncResult,
} from '../ports/stripe-catalog-gateway';
import type {
  StripeSyncOutboxEntry,
  StripeSyncOutboxRepository,
} from '../ports/stripe-sync-outbox-repository';
import { createInMemoryProductRepository, makeProduct } from '../testing/fakes';

import { drainStripeSyncOutbox } from './process-stripe-sync-outbox';
import {
  processStripeSyncOutbox,
  retryDelayMs,
  STRIPE_SYNC_MAX_ATTEMPTS,
} from './process-stripe-sync-outbox';
import { requestProductStripeSync } from './request-stripe-sync';

const NOW = new Date('2026-12-15T12:00:00.000Z');

function createFakeOutboxRepository(seed: StripeSyncOutboxEntry[] = []) {
  const entries = new Map(seed.map((entry) => [entry.id, { ...entry }]));
  let sequence = seed.length;
  const enqueued: Array<{ productId: string; operation: 'SYNC' | 'ARCHIVE' }> = [];

  const repository: StripeSyncOutboxRepository = {
    async enqueue({ productId, operation }) {
      sequence += 1;
      const entry: StripeSyncOutboxEntry = {
        id: `outbox-${sequence}`,
        productId,
        operation,
        status: 'PENDING',
        attempts: 0,
        lastError: null,
        nextAttemptAt: NOW,
        createdAt: NOW,
        updatedAt: NOW,
      };
      entries.set(entry.id, entry);
      enqueued.push({ productId, operation });
      return entry;
    },
    async findById(id) {
      return entries.get(id) ?? null;
    },
    async findDue({ now, limit, productId }) {
      return [...entries.values()]
        .filter(
          (entry) =>
            entry.status === 'PENDING' &&
            entry.nextAttemptAt.getTime() <= now.getTime() &&
            (!productId || entry.productId === productId),
        )
        .slice(0, limit);
    },
    async listRecent() {
      return [...entries.values()];
    },
    async markDone(id) {
      const entry = entries.get(id);
      if (entry) entries.set(id, { ...entry, status: 'DONE' });
    },
    async markRetry(input) {
      const entry = entries.get(input.id);
      if (entry) {
        entries.set(input.id, {
          ...entry,
          status: input.status,
          attempts: input.attempts,
          lastError: input.lastError,
          nextAttemptAt: input.nextAttemptAt,
        });
      }
    },
    async resetForRetry(id, now) {
      const entry = entries.get(id);
      if (!entry) return false;
      entries.set(id, {
        ...entry,
        status: 'PENDING',
        attempts: 0,
        lastError: null,
        nextAttemptAt: now,
      });
      return true;
    },
  };

  return { repository, entries, enqueued };
}

function makeEntry(overrides: Partial<StripeSyncOutboxEntry> = {}): StripeSyncOutboxEntry {
  return {
    id: 'outbox-1',
    productId: 'product-1',
    operation: 'SYNC',
    status: 'PENDING',
    attempts: 0,
    lastError: null,
    nextAttemptAt: NOW,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

const noopLogger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

describe('stripe sync outbox', () => {
  it('requests sync only for existing products', async () => {
    const { repository: productRepository } = createInMemoryProductRepository([makeProduct()]);
    const outbox = createFakeOutboxRepository();
    const deps = { productRepository, outboxRepository: outbox.repository };

    const entry = await requestProductStripeSync(deps, 'product-1');

    expect(entry).toMatchObject({ productId: 'product-1', operation: 'SYNC', status: 'PENDING' });
    await expect(requestProductStripeSync(deps, 'missing')).rejects.toMatchObject({
      code: 'PRODUCT_NOT_FOUND',
    });
  });

  it('syncs a product, persists the stripe price and completes the outbox row', async () => {
    const { repository: productRepository, products } = createInMemoryProductRepository([
      makeProduct({ stripePriceId: 'price_old' }),
    ]);
    const outbox = createFakeOutboxRepository([makeEntry()]);
    const gatewayCalls: StripeProductSyncInput[] = [];
    const stripeGateway = {
      async syncProduct(input: StripeProductSyncInput): Promise<StripeProductSyncResult> {
        gatewayCalls.push(input);
        return { stripePriceId: 'price_new', skipped: false, reason: 'price_updated' };
      },
      async archiveProduct() {
        return { archived: true, reason: 'archived' as const };
      },
    };

    const summary = await processStripeSyncOutbox({
      productRepository,
      outboxRepository: outbox.repository,
      stripeGateway,
      logger: noopLogger,
      now: () => NOW,
    });

    expect(summary).toMatchObject({ processed: 1, succeeded: 1, failed: 0 });
    expect(gatewayCalls).toEqual([
      {
        productId: 'product-1',
        name: 'Teclado Mecânico',
        description: null,
        basePrice: money(19990),
        stripePriceId: 'price_old',
      },
    ]);
    expect(products.get('product-1')?.stripePriceId).toBe('price_new');
    expect(outbox.entries.get('outbox-1')?.status).toBe('DONE');
  });

  it('archives deleted products idempotently', async () => {
    const { repository: productRepository } = createInMemoryProductRepository([]);
    const outbox = createFakeOutboxRepository([
      makeEntry({ operation: 'ARCHIVE', productId: 'deleted-product' }),
    ]);
    const archived: string[] = [];
    const stripeGateway = {
      async syncProduct(): Promise<StripeProductSyncResult> {
        throw new Error('should not sync');
      },
      async archiveProduct(productId: string) {
        archived.push(productId);
        return { archived: false, reason: 'not_found' as const };
      },
    };

    const summary = await processStripeSyncOutbox({
      productRepository,
      outboxRepository: outbox.repository,
      stripeGateway,
      logger: noopLogger,
      now: () => NOW,
    });

    expect(archived).toEqual(['deleted-product']);
    expect(summary.succeeded).toBe(1);
    expect(outbox.entries.get('outbox-1')?.status).toBe('DONE');
  });

  it('keeps a failed operation pending with exponential backoff', async () => {
    const { repository: productRepository } = createInMemoryProductRepository([makeProduct()]);
    const outbox = createFakeOutboxRepository([makeEntry()]);
    const stripeGateway = {
      async syncProduct(): Promise<StripeProductSyncResult> {
        throw new Error('stripe down');
      },
      async archiveProduct() {
        return { archived: true, reason: 'archived' as const };
      },
    };
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

    const summary = await processStripeSyncOutbox({
      productRepository,
      outboxRepository: outbox.repository,
      stripeGateway,
      logger,
      now: () => NOW,
    });

    const entry = outbox.entries.get('outbox-1');
    expect(summary.failed).toBe(1);
    expect(entry).toMatchObject({
      status: 'PENDING',
      attempts: 1,
      lastError: 'stripe down',
      nextAttemptAt: new Date(NOW.getTime() + retryDelayMs(1)),
    });
    expect(logger.error).toHaveBeenCalledWith(
      '[catalog] stripe sync outbox operation failed',
      expect.objectContaining({ outboxId: 'outbox-1', productId: 'product-1' }),
    );
  });

  it('marks the operation FAILED after max attempts and skips it until reset', async () => {
    const { repository: productRepository } = createInMemoryProductRepository([makeProduct()]);
    const outbox = createFakeOutboxRepository([
      makeEntry({ attempts: STRIPE_SYNC_MAX_ATTEMPTS - 1 }),
    ]);
    const stripeGateway = {
      async syncProduct(): Promise<StripeProductSyncResult> {
        throw new Error('still down');
      },
      async archiveProduct() {
        return { archived: true, reason: 'archived' as const };
      },
    };

    await processStripeSyncOutbox({
      productRepository,
      outboxRepository: outbox.repository,
      stripeGateway,
      logger: noopLogger,
      now: () => NOW,
    });

    expect(outbox.entries.get('outbox-1')).toMatchObject({
      status: 'FAILED',
      attempts: STRIPE_SYNC_MAX_ATTEMPTS,
    });
    const second = await processStripeSyncOutbox({
      productRepository,
      outboxRepository: outbox.repository,
      stripeGateway,
      logger: noopLogger,
      now: () => new Date(NOW.getTime() + 10 * 60 * 1000),
    });
    expect(second.processed).toBe(0);
  });

  it('drains due entries in batches until empty', async () => {
    const { repository: productRepository } = createInMemoryProductRepository([
      makeProduct({ id: 'product-1' }),
      makeProduct({ id: 'product-2' }),
    ]);
    const outbox = createFakeOutboxRepository([
      makeEntry({ id: 'a', productId: 'product-1' }),
      makeEntry({ id: 'b', productId: 'product-2' }),
    ]);
    const stripeGateway = {
      async syncProduct(): Promise<StripeProductSyncResult> {
        return { stripePriceId: 'price_1', skipped: false, reason: 'created' };
      },
      async archiveProduct() {
        return { archived: true, reason: 'archived' as const };
      },
    };

    const summary = await drainStripeSyncOutbox({
      productRepository,
      outboxRepository: outbox.repository,
      stripeGateway,
      logger: noopLogger,
      now: () => NOW,
    });

    expect(summary.processed).toBe(2);
    expect(summary.succeeded).toBe(2);
    expect([...outbox.entries.values()].map((entry) => entry.status)).toEqual(['DONE', 'DONE']);
  });
});
