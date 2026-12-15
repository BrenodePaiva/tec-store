import { NextRequest, NextResponse } from 'next/server';

import { timingSafeEqual } from 'node:crypto';

import { getServerEnv } from '@/lib/env';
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
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const summary = await drainStripeSyncOutbox();

    console.info('[cron] stripe sync outbox drained', {
      processed: summary.processed,
      succeeded: summary.succeeded,
      failed: summary.failed,
    });

    return NextResponse.json({ ok: true, summary });
  } catch (error) {
    console.error('[cron] stripe sync outbox failed', error);

    return NextResponse.json({ error: 'Sync failed' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  return handle(request);
}
