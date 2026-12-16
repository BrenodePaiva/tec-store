import { silentLogger, type Logger } from '@/shared/ports/logger';

import type { AdminOrder, OrderStatus, OrdersPage } from '../../domain';
import type { CheckoutSessionStatusGateway } from '../ports/checkout-session-status-gateway';
import type {
  AdminOrderFilters,
  OrderQueryRecord,
  OrderQueryRepository,
} from '../ports/order-query-repository';

import { ADMIN_ORDERS_PAGE_SIZE, parseAdminOrderFilters } from './order-filters';
import type { ApplyExternalStatus, ReconcileLimits } from './reconcile-pending-orders';
import { reconcilePendingOrders } from './reconcile-pending-orders';

export type GetAdminOrdersDeps = {
  orderQueryRepository: OrderQueryRepository;
  sessionStatusGateway: CheckoutSessionStatusGateway;
  applyOrderStatus: ApplyExternalStatus;
  logger?: Logger;
  now?: () => Date;
  reconcileLimits?: ReconcileLimits;
};

export type GetAdminOrdersParams = {
  email?: string;
  status?: string;
  page?: number;
};

export type AdminOrdersPage = OrdersPage<AdminOrder>;

function toAdminOrder(record: OrderQueryRecord, status: OrderStatus): AdminOrder {
  return {
    id: record.id,
    status,
    amount: record.amount,
    currency: record.currency,
    createdAt: record.createdAt,
    items: record.items,
    customerName: record.customerName,
    customerEmail: record.customerEmail ?? '',
  };
}

/**
 * Server-side filtered and paginated admin orders query. Only pending orders
 * on the current page are reconciled against Stripe.
 */
export async function getAdminOrders(
  deps: GetAdminOrdersDeps,
  params: GetAdminOrdersParams = {},
): Promise<AdminOrdersPage> {
  const logger = deps.logger ?? silentLogger;
  const filters: AdminOrderFilters = parseAdminOrderFilters({
    ...(params.email !== undefined ? { email: params.email } : {}),
    ...(params.status !== undefined ? { status: params.status } : {}),
  });
  const pageSize = ADMIN_ORDERS_PAGE_SIZE;
  const requestedPage =
    typeof params.page === 'number' && Number.isFinite(params.page)
      ? Math.max(1, Math.trunc(params.page))
      : 1;

  const [total, initialOrders] = await Promise.all([
    deps.orderQueryRepository.countAdminOrders(filters),
    deps.orderQueryRepository.findAdminOrders({
      filters,
      skip: (requestedPage - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);

  const orders =
    currentPage === requestedPage
      ? initialOrders
      : await deps.orderQueryRepository.findAdminOrders({
          filters,
          skip: (currentPage - 1) * pageSize,
          take: pageSize,
        });

  const reconciledStatuses = await reconcilePendingOrders(
    {
      sessionStatusGateway: deps.sessionStatusGateway,
      applyOrderStatus: deps.applyOrderStatus,
      logger,
      ...(deps.now ? { now: deps.now } : {}),
      ...(deps.reconcileLimits ? { limits: deps.reconcileLimits } : {}),
    },
    orders.map((order) => ({
      id: order.id,
      status: order.status,
      stripeSessionId: order.stripeSessionId,
      createdAt: order.createdAt,
    })),
  );

  return {
    orders: orders.map((order) =>
      toAdminOrder(order, reconciledStatuses.get(order.id) ?? order.status),
    ),
    total,
    page: currentPage,
    pageSize,
    totalPages,
  };
}
