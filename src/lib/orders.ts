import { headers } from 'next/headers';

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { stripe } from '@/lib/stripe';

export type OrderItem = {
  productId: string;
  quantity: number;
  name: string;
  imageUrl: string | null;
  unitPrice: number;
  discountPercentage: number;
  subtotal: number;
};

export type UserOrder = {
  id: string;
  status: string;
  amount: number;
  currency: string;
  createdAt: Date;
  items: OrderItem[];
};

export async function getAuthenticatedUserId(): Promise<string | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user?.id ?? null;
}

type ReconcileStatus = 'PAID' | 'CANCELED';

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

        await prisma.order.updateMany({
          where: { id: order.id, status: 'PENDING' },
          data: { status },
        });

        statuses.set(order.id, status);
      } catch (error) {
        console.error(`Failed to reconcile order ${order.id}:`, error);
      }
    }),
  );

  return statuses;
}

export async function getUserOrders(): Promise<UserOrder[] | null> {
  const userId = await getAuthenticatedUserId();
  if (!userId) return null;

  const orders = await prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  const reconciledStatuses = await reconcilePendingOrders(orders);

  const productIds = new Set<string>();
  for (const order of orders) {
    const meta = order.metadata as {
      items?: Array<{
        productId: string;
        quantity: number;
        unitPrice?: number;
        discountPercentage?: number;
      }>;
    } | null;
    meta?.items?.forEach((item) => productIds.add(item.productId));
  }

  const products = productIds.size
    ? await prisma.product.findMany({
        where: { id: { in: [...productIds] } },
        include: { images: true },
      })
    : [];

  const productMap = new Map(products.map((product) => [product.id, product]));

  return orders.map((order) => {
    const meta = order.metadata as {
      items?: Array<{
        productId: string;
        quantity: number;
        unitPrice?: number;
        discountPercentage?: number;
      }>;
    } | null;
    const items = (meta?.items ?? []).map((item) => {
      const product = productMap.get(item.productId);
      const unitPrice = (item.unitPrice ?? 0) / 100;
      const discountPercentage = item.discountPercentage ?? 0;
      const primaryImage =
        product?.images?.find((image) => image.isPrimary) ?? product?.images?.[0];

      return {
        productId: item.productId,
        quantity: item.quantity,
        name: product?.name ?? 'Produto indisponível',
        imageUrl: primaryImage?.imageUrl ?? null,
        unitPrice,
        discountPercentage,
        subtotal: Math.round(unitPrice * 100 * item.quantity) / 100,
      };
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
