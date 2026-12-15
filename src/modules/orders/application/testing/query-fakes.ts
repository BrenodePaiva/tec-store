import { money } from '@/shared/domain/money';

import type { OrderStatus } from '../../domain';
import type {
  CheckoutSessionStatusGateway,
  ExternalOrderStatus,
} from '../ports/checkout-session-status-gateway';
import type {
  AdminOrderFilters,
  OrderQueryRecord,
  OrderQueryRepository,
  OrderReviewRating,
  OrderReviewRatingReader,
} from '../ports/order-query-repository';

export function makeOrderQueryRecord(overrides: Partial<OrderQueryRecord> = {}): OrderQueryRecord {
  return {
    id: 'order-1',
    userId: 'user-1',
    status: 'PENDING',
    amount: money(19990),
    currency: 'brl',
    createdAt: new Date('2026-12-15T11:00:00.000Z'),
    stripeSessionId: 'cs_1',
    customerName: 'Cliente Teste',
    customerEmail: 'buyer@test.com',
    items: [
      {
        productId: 'product-1',
        productSlug: 'teclado-mecanico',
        quantity: 2,
        name: 'Teclado Mecânico',
        imageUrl: null,
        unitPrice: money(9995),
        discountPercentage: 0,
        subtotal: money(19990),
      },
    ],
    ...overrides,
  };
}

function matchesFilters(record: OrderQueryRecord, filters: AdminOrderFilters): boolean {
  if (filters.status && record.status !== filters.status) return false;

  if (
    filters.email &&
    !(record.customerEmail ?? '').toLowerCase().includes(filters.email.toLowerCase())
  ) {
    return false;
  }

  return true;
}

export function createFakeOrderQueryRepository(seed: OrderQueryRecord[] = []) {
  const records = seed.map((record) => ({ ...record, items: [...record.items] }));
  const calls = {
    findUserOrders: [] as Array<{ userId: string; take: number }>,
    findByStripeSessionId: [] as Array<{ userId: string; stripeSessionId: string }>,
    countAdminOrders: [] as AdminOrderFilters[],
    findAdminOrders: [] as Array<{ filters: AdminOrderFilters; skip: number; take: number }>,
  };

  const repository: OrderQueryRepository = {
    async findUserOrders({ userId, take }) {
      calls.findUserOrders.push({ userId, take });

      return records
        .filter((record) => record.userId === userId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, take);
    },

    async findByStripeSessionId({ userId, stripeSessionId }) {
      calls.findByStripeSessionId.push({ userId, stripeSessionId });

      return (
        records.find(
          (record) => record.userId === userId && record.stripeSessionId === stripeSessionId,
        ) ?? null
      );
    },

    async countAdminOrders(filters) {
      calls.countAdminOrders.push(filters);

      return records.filter((record) => matchesFilters(record, filters)).length;
    },

    async findAdminOrders({ filters, skip, take }) {
      calls.findAdminOrders.push({ filters, skip, take });

      return records
        .filter((record) => matchesFilters(record, filters))
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(skip, skip + take);
    },
  };

  return { repository, calls, records };
}

export function createFakeReviewRatingReader(
  ratings: Record<string, Record<string, number>> = {},
): OrderReviewRatingReader & {
  calls: Array<{ userId: string; productIds: string[] }>;
} {
  const calls: Array<{ userId: string; productIds: string[] }> = [];

  return {
    calls,
    async getUserReviewRatings(userId, productIds): Promise<OrderReviewRating[]> {
      calls.push({ userId, productIds: [...productIds] });
      const userRatings = ratings[userId] ?? {};

      return productIds
        .filter((productId) => productId in userRatings)
        .map((productId) => ({ productId, rating: userRatings[productId]! }));
    },
  };
}

export function createFakeCheckoutSessionStatusGateway(
  options: {
    statuses?: Record<string, ExternalOrderStatus | null>;
    lookup?: (sessionId: string) => Promise<ExternalOrderStatus | null>;
  } = {},
) {
  const calls: string[] = [];
  let active = 0;
  let maxActive = 0;

  const gateway: CheckoutSessionStatusGateway = {
    async getSessionStatus(sessionId) {
      calls.push(sessionId);
      active += 1;
      maxActive = Math.max(maxActive, active);

      try {
        if (options.lookup) {
          return await options.lookup(sessionId);
        }

        return options.statuses?.[sessionId] ?? null;
      } finally {
        active -= 1;
      }
    },
  };

  return {
    gateway,
    calls,
    metrics: {
      get maxActive() {
        return maxActive;
      },
    },
  };
}

export function createFakeApplyOrderStatus(
  options: {
    result?: (
      orderId: string,
      target: ExternalOrderStatus,
    ) => {
      updated: boolean;
      status?: OrderStatus;
    };
  } = {},
) {
  const calls: Array<{ orderId: string; targetStatus: ExternalOrderStatus }> = [];

  return {
    calls,
    applyOrderStatus: async (input: { orderId: string; targetStatus: ExternalOrderStatus }) => {
      calls.push(input);

      if (options.result) {
        return options.result(input.orderId, input.targetStatus);
      }

      return { updated: true, status: input.targetStatus as OrderStatus };
    },
  };
}
