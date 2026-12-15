import type { OrderStatus } from '@/modules/orders/domain';
import { money } from '@/shared/domain/money';

import type { CheckoutLine, CheckoutProduct } from '../../domain';
import type { CatalogProductReader } from '../ports/catalog-product-reader';
import type { CheckoutSessionGateway } from '../ports/checkout-session-gateway';
import type { StripeCustomerRepository, StripeCustomerRecord } from '../ports/customer-repository';
import type {
  CheckoutOrder,
  CheckoutOrderRepository,
  CreatePendingCheckoutOrderInput,
} from '../ports/order-repository';

const BASE_DATE = new Date('2026-01-01T00:00:00.000Z');

export function makeCheckoutProduct(overrides: Partial<CheckoutProduct> = {}): CheckoutProduct {
  return {
    id: 'product-1',
    name: 'Teclado Mecânico',
    slug: 'teclado-mecanico',
    basePrice: money(19990),
    discountPercentage: 0,
    stock: 5,
    isActive: true,
    stripePriceId: 'price_1',
    images: [
      {
        id: 'image-1',
        imageUrl: 'https://cdn.test/product.webp',
        alt: 'Teclado Mecânico',
        isPrimary: true,
      },
    ],
    ...overrides,
  };
}

export function createFakeCatalogProductReader(
  seed: CheckoutProduct[] = [],
): CatalogProductReader & { products: Map<string, CheckoutProduct> } {
  const products = new Map(seed.map((product) => [product.id, product]));

  return {
    products,
    async findActiveByIds(ids) {
      return ids
        .map((id) => products.get(id))
        .filter((product): product is CheckoutProduct => Boolean(product && product.isActive));
    },
  };
}

export function createInMemoryCustomerRepository(
  seed: StripeCustomerRecord[] = [],
): StripeCustomerRepository & {
  customers: Map<string, StripeCustomerRecord>;
  beforeNextSave(callback: () => void): void;
} {
  const customers = new Map(seed.map((record) => [record.userId, { ...record }]));
  let nextSaveCallback: (() => void) | null = null;

  return {
    customers,
    beforeNextSave(callback) {
      nextSaveCallback = callback;
    },
    async findByUserId(userId) {
      const record = customers.get(userId);
      return record ? { ...record } : null;
    },
    async saveIfAbsent(input) {
      if (nextSaveCallback) {
        const callback = nextSaveCallback;
        nextSaveCallback = null;
        callback();
      }

      const existing = customers.get(input.userId);

      if (existing) {
        return { ...existing };
      }

      const record = { ...input };
      customers.set(input.userId, record);
      return { ...record };
    },
  };
}

export type FakeCheckoutOrder = CheckoutOrder & {
  stripeCustomerId: string;
  amount: number;
  lines: CheckoutLine[];
  failedAt?: Date;
  createdAt: Date;
};

export function createInMemoryCheckoutOrderRepository(
  seed: FakeCheckoutOrder[] = [],
): CheckoutOrderRepository & {
  orders: Map<string, FakeCheckoutOrder>;
  ordersByKey: Map<string, FakeCheckoutOrder>;
  failCreateCount: number;
} {
  const orders = new Map(seed.map((order) => [order.id, { ...order }]));
  const ordersByKey = new Map(
    seed
      .filter((order) => order.idempotencyKey)
      .map((order) => [order.idempotencyKey as string, orders.get(order.id)!]),
  );
  let sequence = seed.length;
  const state = { failCreateCount: 0 };

  const repository: CheckoutOrderRepository = {
    async findByIdempotencyKey(key) {
      return ordersByKey.get(key) ?? null;
    },
    async createPending(input: CreatePendingCheckoutOrderInput) {
      if (state.failCreateCount > 0) {
        state.failCreateCount -= 1;
        throw new Error('database unavailable');
      }

      if (ordersByKey.has(input.idempotencyKey)) {
        throw new Error('unique constraint violated');
      }

      sequence += 1;
      const order: FakeCheckoutOrder = {
        id: `order-${sequence}`,
        userId: input.userId,
        status: 'PENDING' as OrderStatus,
        stripeCustomerId: input.stripeCustomerId,
        stripeSessionId: null,
        stripeSessionUrl: null,
        idempotencyKey: input.idempotencyKey,
        amount: input.amount.amount,
        lines: [...input.lines],
        createdAt: BASE_DATE,
      };

      orders.set(order.id, order);
      ordersByKey.set(input.idempotencyKey, order);
      return order;
    },
    async attachSession({ orderId, sessionId, sessionUrl }) {
      const order = orders.get(orderId);

      if (!order) throw new Error(`Order ${orderId} not found`);

      order.stripeSessionId = sessionId;
      order.stripeSessionUrl = sessionUrl;
    },
    async markFailed(orderId, failedAt) {
      const order = orders.get(orderId);

      if (order && order.status === 'PENDING') {
        order.status = 'FAILED';
        order.failedAt = failedAt;
      }
    },
  };

  return Object.assign(repository, {
    orders,
    ordersByKey,
    get failCreateCount() {
      return state.failCreateCount;
    },
    set failCreateCount(value: number) {
      state.failCreateCount = value;
    },
  });
}

export function createFakeCheckoutSessionGateway(
  overrides: {
    createCustomer?: CheckoutSessionGateway['createCustomer'];
    createSession?: CheckoutSessionGateway['createSession'];
  } = {},
): CheckoutSessionGateway & {
  calls: {
    createCustomer: Parameters<CheckoutSessionGateway['createCustomer']>[0][];
    createSession: Parameters<CheckoutSessionGateway['createSession']>[0][];
  };
} {
  let sequence = 0;
  const calls: {
    createCustomer: Parameters<CheckoutSessionGateway['createCustomer']>[0][];
    createSession: Parameters<CheckoutSessionGateway['createSession']>[0][];
  } = {
    createCustomer: [],
    createSession: [],
  };

  return {
    calls,
    async createCustomer(input) {
      calls.createCustomer.push(input);
      if (overrides.createCustomer) return overrides.createCustomer(input);
      sequence += 1;
      return { id: `cus_${sequence}` };
    },
    async createSession(input) {
      calls.createSession.push(input);
      if (overrides.createSession) return overrides.createSession(input);
      sequence += 1;
      const id = `cs_${sequence}`;
      return { id, url: `https://checkout.stripe.test/${id}` };
    },
  };
}
