import type { Money } from '@/shared/domain/money';

import type { OrderStatus } from './order-status';

export type OrderItem = {
  productId: string | null;
  productSlug: string | null;
  quantity: number;
  name: string;
  imageUrl: string | null;
  unitPrice: Money;
  discountPercentage: number;
  subtotal: Money;
  reviewed?: boolean;
  reviewRating?: number | null;
};

export type UserOrder = {
  id: string;
  status: OrderStatus;
  amount: Money;
  currency: string;
  createdAt: Date;
  items: OrderItem[];
};

export type AdminOrder = UserOrder & {
  customerName: string | null;
  customerEmail: string;
};

export type OrdersPage<TOrder> = {
  orders: TOrder[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};
