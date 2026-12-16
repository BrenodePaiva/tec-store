import type { OrderStatus } from '../../domain';
import { parseOrderStatus } from '../../domain';
import type { AdminOrderFilters } from '../ports/order-query-repository';

export const ADMIN_ORDERS_PAGE_SIZE = 10;
export const USER_ORDERS_LIMIT = 50;

export function parseAdminOrderFilters(input: {
  email?: string;
  status?: string;
}): AdminOrderFilters {
  const email = input.email?.trim();
  const status = parseOrderStatus(input.status);

  return {
    ...(email ? { email } : {}),
    ...(status ? { status } : {}),
  };
}

export function parseAdminOrdersPage(value: number | string | null | undefined): number {
  const parsed = typeof value === 'number' ? Math.trunc(value) : Number.parseInt(value ?? '', 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function normalizeOrderStatusFilter(value: string | undefined): OrderStatus | undefined {
  return parseOrderStatus(value);
}
