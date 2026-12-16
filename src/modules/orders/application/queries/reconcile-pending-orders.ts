import { silentLogger, type Logger } from '@/shared/ports/logger';

import type { OrderStatus } from '../../domain';
import type {
  CheckoutSessionStatusGateway,
  ExternalOrderStatus,
} from '../ports/checkout-session-status-gateway';

export const RECONCILE_MAX_AGE_HOURS = 24;
export const RECONCILE_MAX_ORDERS = 10;
export const RECONCILE_CONCURRENCY = 5;
export const RECONCILE_TIMEOUT_MS = 3_000;

export type ReconcileOrderCandidate = {
  id: string;
  status: OrderStatus;
  stripeSessionId: string | null;
  createdAt: Date;
};

export type ReconcileLimits = {
  maxAgeHours?: number;
  maxOrders?: number;
  concurrency?: number;
  timeoutMs?: number;
};

export type ApplyExternalStatus = (input: {
  orderId: string;
  targetStatus: ExternalOrderStatus;
}) => Promise<{ updated: boolean; status?: OrderStatus }>;

export type ReconcilePendingOrdersDeps = {
  sessionStatusGateway: CheckoutSessionStatusGateway;
  applyOrderStatus: ApplyExternalStatus;
  logger?: Logger;
  now?: () => Date;
  limits?: ReconcileLimits;
};

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('reconciliation timeout')), timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

/**
 * Reconciles a bounded subset of recent pending orders against Stripe. Only
 * PENDING orders with a session created within `maxAgeHours` are checked, at
 * most `maxOrders` per call, with limited concurrency and a per-call timeout.
 */
export async function reconcilePendingOrders(
  deps: ReconcilePendingOrdersDeps,
  orders: ReadonlyArray<ReconcileOrderCandidate>,
): Promise<Map<string, OrderStatus>> {
  const logger = deps.logger ?? silentLogger;
  const now = deps.now ?? (() => new Date());
  const maxAgeHours = deps.limits?.maxAgeHours ?? RECONCILE_MAX_AGE_HOURS;
  const maxOrders = deps.limits?.maxOrders ?? RECONCILE_MAX_ORDERS;
  const concurrency = Math.max(1, deps.limits?.concurrency ?? RECONCILE_CONCURRENCY);
  const timeoutMs = deps.limits?.timeoutMs ?? RECONCILE_TIMEOUT_MS;
  const cutoff = new Date(now().getTime() - maxAgeHours * 60 * 60 * 1000);

  const candidates = orders
    .filter(
      (order) =>
        order.status === 'PENDING' &&
        Boolean(order.stripeSessionId) &&
        order.createdAt.getTime() >= cutoff.getTime(),
    )
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, Math.max(0, maxOrders));

  const statuses = new Map<string, OrderStatus>();

  if (candidates.length === 0) {
    return statuses;
  }

  let cursor = 0;

  const worker = async () => {
    while (cursor < candidates.length) {
      const order = candidates[cursor];
      cursor += 1;

      if (!order || !order.stripeSessionId) continue;

      try {
        const status = await withTimeout(
          deps.sessionStatusGateway.getSessionStatus(order.stripeSessionId),
          timeoutMs,
        );

        if (!status) continue;

        const result = await deps.applyOrderStatus({
          orderId: order.id,
          targetStatus: status,
        });

        const resolvedStatus = result.updated ? status : result.status;

        if (resolvedStatus) {
          statuses.set(order.id, resolvedStatus);
        }
      } catch (error) {
        logger.warn('[orders] failed to reconcile pending order', {
          orderId: order.id,
          error,
        });
      }
    }
  };

  const workerCount = Math.min(concurrency, candidates.length);

  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  logger.info('[orders] reconciliation finished', {
    checked: candidates.length,
    resolved: statuses.size,
  });

  return statuses;
}
