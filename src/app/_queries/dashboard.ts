import 'server-only';

import { getRevenueDashboard, type RangePreset } from '@/modules/analytics';

/**
 * Dashboard reads are transactional, so v1 renders without `'use cache'`.
 * If caching is added later, invalidate a `dashboard` tag from the Stripe
 * webhook and from the pending-order reconciliation.
 */
export async function getDashboard(preset: RangePreset) {
  return getRevenueDashboard({ preset });
}
