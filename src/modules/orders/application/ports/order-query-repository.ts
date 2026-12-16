import type { Money } from '@/shared/domain/money';

import type { OrderItem, OrderStatus } from '../../domain';

export type AdminOrderFilters = {
  email?: string;
  status?: OrderStatus;
};

/**
 * Persistence read model. Contains reconciliation metadata (`userId`,
 * `stripeSessionId`) that the application strips before exposing order views.
 */
export type OrderQueryRecord = {
  id: string;
  userId: string;
  status: OrderStatus;
  amount: Money;
  currency: string;
  createdAt: Date;
  stripeSessionId: string | null;
  customerName: string | null;
  customerEmail: string | null;
  items: OrderItem[];
};

export interface OrderQueryRepository {
  findUserOrders(input: { userId: string; take: number }): Promise<OrderQueryRecord[]>;
  findByStripeSessionId(input: {
    userId: string;
    stripeSessionId: string;
  }): Promise<OrderQueryRecord | null>;
  countAdminOrders(filters: AdminOrderFilters): Promise<number>;
  findAdminOrders(input: {
    filters: AdminOrderFilters;
    skip: number;
    take: number;
  }): Promise<OrderQueryRecord[]>;
}

export interface OrderReviewRating {
  productId: string;
  rating: number;
}

export interface OrderReviewRatingReader {
  getUserReviewRatings(userId: string, productIds: string[]): Promise<OrderReviewRating[]>;
}
