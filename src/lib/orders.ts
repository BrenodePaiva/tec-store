import 'server-only';

import { getSession } from '@/lib/auth-guard';
import { mapOrderItemToView } from '@/lib/order-item-mapper';
import type { AdminOrder, UserOrder } from '@/lib/order-status';
import { statusLabels } from '@/lib/order-status';
import { prisma } from '@/lib/prisma';
import { stripe } from '@/lib/stripe';
import { applyOrderStatus } from '@/modules/orders';
import { getUserReviewRatings } from '@/modules/reviews';

type ReconcileStatus = 'PAID' | 'CANCELED';

const orderItemsInclude = {
  orderItems: {
    include: {
      product: {
        include: { images: true },
      },
    },
  },
} as const;

/**
 * O webhook pode não ser entregue (ex.: ambiente local sem `stripe listen`).
 * Para pedidos pendentes, confirma o estado real na Stripe na primeira leitura.
 */
async function reconcilePendingOrders(
  orders: Array<{ id: string; status: string; stripeSessionId: string | null }>,
): Promise<Map<string, ReconcileStatus>> {
  const pending = orders.filter((order) => order.status === 'PENDING' && order.stripeSessionId);
  const statuses = new Map<string, ReconcileStatus>();

  await Promise.all(
    pending.map(async (order) => {
      try {
        const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId!);

        const status: ReconcileStatus | null =
          session.payment_status === 'paid'
            ? 'PAID'
            : session.status === 'expired'
              ? 'CANCELED'
              : null;

        if (!status) return;

        const result = await applyOrderStatus({ orderId: order.id, targetStatus: status });

        if (result.updated) {
          statuses.set(order.id, status);
        }
      } catch (error) {
        console.error(`Failed to reconcile order ${order.id}:`, error);
      }
    }),
  );

  return statuses;
}

function collectProductIds(orders: Array<{ orderItems: Array<{ productId: string | null }> }>) {
  const productIds = new Set<string>();

  for (const order of orders) {
    order.orderItems.forEach((item) => {
      if (item.productId) productIds.add(item.productId);
    });
  }

  return productIds;
}

export async function getUserOrders(): Promise<UserOrder[] | null> {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const orders = await prisma.order.findMany({
    where: { userId },
    include: orderItemsInclude,
    orderBy: { createdAt: 'desc' },
  });

  const reconciledStatuses = await reconcilePendingOrders(orders);

  const productIds = collectProductIds(orders);

  const reviewRatings = productIds.size ? await getUserReviewRatings(userId, [...productIds]) : [];
  const reviewRatingMap = new Map(reviewRatings.map((review) => [review.productId, review.rating]));

  return orders.map((order) => {
    const items = order.orderItems.map((item) => {
      const rating = item.productId ? (reviewRatingMap.get(item.productId) ?? null) : null;

      return mapOrderItemToView(item, {
        reviewed: item.productId ? reviewRatingMap.has(item.productId) : false,
        reviewRating: rating,
      });
    });

    return {
      id: order.id,
      status: reconciledStatuses.get(order.id) ?? order.status,
      amount: order.amount / 100,
      currency: order.currency,
      createdAt: order.createdAt,
      items,
    };
  });
}

type AdminOrderFilters = {
  email?: string;
  status?: string;
};

export const ADMIN_ORDERS_PAGE_SIZE = 10;

export type AdminOrdersPage = {
  orders: AdminOrder[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

type GetAdminOrdersParams = AdminOrderFilters & {
  page?: number;
};

export async function getAdminOrders({
  page = 1,
  ...filters
}: GetAdminOrdersParams = {}): Promise<AdminOrdersPage> {
  const orders = await prisma.order.findMany({
    include: {
      user: {
        select: {
          name: true,
          email: true,
        },
      },
      ...orderItemsInclude,
    },
    orderBy: { createdAt: 'desc' },
  });

  const reconciledStatuses = await reconcilePendingOrders(orders);

  const mappedOrders = orders.map((order): AdminOrder => {
    const items = order.orderItems.map((item) => mapOrderItemToView(item));

    return {
      id: order.id,
      status: reconciledStatuses.get(order.id) ?? order.status,
      amount: order.amount / 100,
      currency: order.currency,
      createdAt: order.createdAt,
      items,
      customerName: order.user.name ?? null,
      customerEmail: order.user.email,
    };
  });

  const filteredOrders = filterAdminOrders(mappedOrders, filters);

  const total = filteredOrders.length;
  const totalPages = Math.max(1, Math.ceil(total / ADMIN_ORDERS_PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);
  const start = (currentPage - 1) * ADMIN_ORDERS_PAGE_SIZE;

  return {
    orders: filteredOrders.slice(start, start + ADMIN_ORDERS_PAGE_SIZE),
    total,
    page: currentPage,
    pageSize: ADMIN_ORDERS_PAGE_SIZE,
    totalPages,
  };
}

/**
 * Filtra em memória após a reconciliação com a Stripe: filtrar no banco por
 * `PAID` esconderia pedidos pagos cujo webhook ainda não chegou.
 */
function filterAdminOrders(orders: AdminOrder[], filters: AdminOrderFilters): AdminOrder[] {
  const email = filters.email?.trim().toLowerCase();
  const rawStatus = filters.status?.trim().toUpperCase();
  const status = rawStatus && rawStatus in statusLabels ? rawStatus : undefined;

  if (!email && !status) return orders;

  return orders.filter((order) => {
    if (email && !order.customerEmail.toLowerCase().includes(email)) return false;
    if (status && order.status !== status) return false;

    return true;
  });
}
