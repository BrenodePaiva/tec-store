import 'server-only';

import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { money } from '@/shared/domain/money';

import type {
  AdminOrderFilters,
  OrderQueryRecord,
  OrderQueryRepository,
} from '../../application/ports/order-query-repository';
import type { OrderStatus } from '../../domain';
import { mapOrderItemToView } from '../../domain';

const orderItemsInclude = {
  orderItems: {
    include: {
      product: {
        include: { images: true },
      },
    },
  },
} satisfies Prisma.OrderInclude;

const adminOrderInclude = {
  ...orderItemsInclude,
  user: {
    select: {
      name: true,
      email: true,
    },
  },
} satisfies Prisma.OrderInclude;

type UserOrderRecord = Prisma.OrderGetPayload<{ include: typeof orderItemsInclude }>;
type AdminOrderRecord = Prisma.OrderGetPayload<{ include: typeof adminOrderInclude }>;

function toQueryRecord(
  record: UserOrderRecord | AdminOrderRecord,
  customer?: { name: string | null; email: string },
): OrderQueryRecord {
  return {
    id: record.id,
    userId: record.userId,
    status: record.status as OrderStatus,
    amount: money(record.amount),
    currency: record.currency,
    createdAt: record.createdAt,
    stripeSessionId: record.stripeSessionId,
    customerName: customer?.name ?? null,
    customerEmail: customer?.email ?? null,
    items: record.orderItems.map((item) => mapOrderItemToView(item)),
  };
}

function buildAdminWhere(filters: AdminOrderFilters): Prisma.OrderWhereInput {
  return {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.email
      ? {
          user: {
            email: {
              contains: filters.email,
              mode: 'insensitive',
            },
          },
        }
      : {}),
  };
}

export const prismaOrderQueryRepository: OrderQueryRepository = {
  async findUserOrders({ userId, take }) {
    const orders = await prisma.order.findMany({
      where: { userId },
      include: orderItemsInclude,
      orderBy: { createdAt: 'desc' },
      take,
    });

    return orders.map((order) => toQueryRecord(order));
  },

  async findByStripeSessionId({ userId, stripeSessionId }) {
    const order = await prisma.order.findFirst({
      where: { userId, stripeSessionId },
      include: orderItemsInclude,
    });

    return order ? toQueryRecord(order) : null;
  },

  async countAdminOrders(filters) {
    return prisma.order.count({ where: buildAdminWhere(filters) });
  },

  async findAdminOrders({ filters, skip, take }) {
    const orders = await prisma.order.findMany({
      where: buildAdminWhere(filters),
      include: adminOrderInclude,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });

    return orders.map((order) => toQueryRecord(order, order.user));
  },
};
