export type OrderItem = {
  productId: string | null;
  productSlug: string | null;
  quantity: number;
  name: string;
  imageUrl: string | null;
  unitPrice: number;
  discountPercentage: number;
  subtotal: number;
  reviewed?: boolean;
  reviewRating?: number | null;
};

export type UserOrder = {
  id: string;
  status: string;
  amount: number;
  currency: string;
  createdAt: Date;
  items: OrderItem[];
};

export type AdminOrder = UserOrder & {
  customerName: string | null;
  customerEmail: string;
};

export const statusLabels: Record<string, string> = {
  PENDING: 'Pendente',
  PAID: 'Pago',
  FAILED: 'Falhou',
  CANCELED: 'Cancelado',
  REFUNDED: 'Reembolsado',
};

export const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  PENDING: 'secondary',
  PAID: 'default',
  FAILED: 'destructive',
  CANCELED: 'outline',
  REFUNDED: 'outline',
};
