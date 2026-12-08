import { connection } from 'next/server';

import 'server-only';

import { getRevenueDashboard, type RangePreset } from '@/modules/analytics';

/**
 * Dashboard reads are transactional, so v1 renders at request time instead of
 * being cached. If caching is added later, invalidate a `dashboard` tag from
 * the Stripe webhook and from the pending-order reconciliation.
 */
export async function getDashboard(preset: RangePreset) {
  await connection();

  return getRevenueDashboard({ preset });
}
