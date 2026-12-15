import { connection } from 'next/server';

import 'server-only';

import { requireAdmin } from '@/lib/auth-guard';
import {
  getCustomerInsights,
  getProductPerformance,
  getRevenueDashboard,
  hasDemoOrders,
  type RangePreset,
} from '@/modules/analytics';

/**
 * Dashboard reads are transactional, so it renders at request time instead of
 * being cached. If caching is added later, invalidate a `dashboard` tag from
 * the Stripe webhook and from the pending-order reconciliation.
 */
export async function getDashboard(preset: RangePreset) {
  await requireAdmin();
  await connection();

  // One clock for every query so all sections share the exact same period.
  const now = new Date();

  const [revenue, products, customers, demoOrders] = await Promise.all([
    getRevenueDashboard({ preset, now }),
    getProductPerformance({ preset, now }),
    getCustomerInsights({ preset, now }),
    hasDemoOrders({ preset, now }),
  ]);

  return { ...revenue, products, customers, hasDemoOrders: demoOrders };
}
