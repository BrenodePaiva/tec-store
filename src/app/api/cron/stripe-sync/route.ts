import { NextRequest, NextResponse } from 'next/server';

import { timingSafeEqual } from 'node:crypto';

import { getServerEnv } from '@/lib/env';
import { logger } from '@/lib/logger';
import { drainStripeSyncOutbox } from '@/modules/catalog';

function isAuthorized(request: NextRequest): boolean {
  const secret = getServerEnv().CRON_SECRET;
  const header = request.headers.get('authorization');

  if (!secret || !header) {
    return false;
  }

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);

  return expected.length === received.length && timingSafeEqual(expected, received);
}

async function handle(request: NextRequest) {
  const log = logger.with({ flow: 'stripe-sync' });

  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const summary = await drainStripeSyncOutbox();

    log.info('stripe sync outbox drained', {
      processed: summary.processed,
      succeeded: summary.succeeded,
      failed: summary.failed,
    });

    return NextResponse.json({ ok: true, summary });
  } catch (error) {
    log.error('stripe sync outbox failed', { error });

    return NextResponse.json({ error: 'Sync failed' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  return handle(request);
}
