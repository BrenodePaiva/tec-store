import 'server-only';

import { prisma } from '@/lib/prisma';

import type {
  StripeSyncOutboxEntry,
  StripeSyncOutboxRepository,
} from '../../application/ports/stripe-sync-outbox-repository';

function toEntry(record: {
  id: string;
  productId: string;
  operation: 'SYNC' | 'ARCHIVE';
  status: 'PENDING' | 'DONE' | 'FAILED';
  attempts: number;
  lastError: string | null;
  nextAttemptAt: Date;
  createdAt: Date;
  updatedAt: Date;
}): StripeSyncOutboxEntry {
  return {
    id: record.id,
    productId: record.productId,
    operation: record.operation,
    status: record.status,
    attempts: record.attempts,
    lastError: record.lastError,
    nextAttemptAt: record.nextAttemptAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export const prismaStripeSyncOutboxRepository: StripeSyncOutboxRepository = {
  async enqueue({ productId, operation }) {
    const entry = await prisma.stripeSyncOutbox.create({
      data: {
        productId,
        operation,
        status: 'PENDING',
      },
    });

    return toEntry(entry);
  },

  async findById(id) {
    const entry = await prisma.stripeSyncOutbox.findUnique({ where: { id } });

    return entry ? toEntry(entry) : null;
  },

  async findDue({ now, limit, productId }) {
    const entries = await prisma.stripeSyncOutbox.findMany({
      where: {
        status: 'PENDING',
        nextAttemptAt: { lte: now },
        ...(productId ? { productId } : {}),
      },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });

    return entries.map(toEntry);
  },

  async listRecent({ limit = 20 } = {}) {
    const entries = await prisma.stripeSyncOutbox.findMany({
      where: { status: { in: ['PENDING', 'FAILED'] } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return entries.map(toEntry);
  },

  async markDone(id) {
    await prisma.stripeSyncOutbox.update({
      where: { id },
      data: { status: 'DONE', lastError: null },
    });
  },

  async markRetry({ id, status, attempts, lastError, nextAttemptAt }) {
    await prisma.stripeSyncOutbox.update({
      where: { id },
      data: { status, attempts, lastError, nextAttemptAt },
    });
  },

  async resetForRetry(id, now) {
    const result = await prisma.stripeSyncOutbox.updateMany({
      where: { id, status: { in: ['PENDING', 'FAILED'] } },
      data: {
        status: 'PENDING',
        attempts: 0,
        lastError: null,
        nextAttemptAt: now,
      },
    });

    return result.count > 0;
  },
};
