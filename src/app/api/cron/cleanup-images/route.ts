import { NextRequest, NextResponse } from 'next/server';

import { timingSafeEqual } from 'node:crypto';

import { getServerEnv } from '@/lib/env';
import { cleanupOrphanedImages } from '@/modules/catalog';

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
    const result = await cleanupOrphanedImages();

    console.info('[cron] orphaned images cleanup finished', result);

    return NextResponse.json({ ok: true, result });
  } catch (error) {
    console.error('[cron] orphaned images cleanup failed', error);

    return NextResponse.json({ error: 'Cleanup failed' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  return handle(request);
}
