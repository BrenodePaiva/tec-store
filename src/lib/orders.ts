import 'server-only';

import { getSession } from '@/lib/auth-guard';
import type { AdminOrder, UserOrder } from '@/lib/order-status';
import { prisma } from '@/lib/prisma';
import { stripe } from '@/lib/stripe';
import { getUserReviewRatings } from '@/modules/reviews';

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
  const session = await getSession();
  const userId = session?.user?.id;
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

  const reviewRatings = productIds.size ? await getUserReviewRatings(userId, [...productIds]) : [];
  const reviewRatingMap = new Map(reviewRatings.map((review) => [review.productId, review.rating]));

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
        productSlug: product?.slug ?? null,
        quantity: item.quantity,
        name: product?.name ?? 'Produto indisponível',
        imageUrl: primaryImage?.imageUrl ?? null,
        unitPrice,
        discountPercentage,
        subtotal: Math.round(unitPrice * 100 * item.quantity) / 100,
        reviewed: reviewRatingMap.has(item.productId),
        reviewRating: reviewRatingMap.get(item.productId) ?? null,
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

export async function getAdminOrders(): Promise<AdminOrder[]> {
  const orders = await prisma.order.findMany({
    include: {
      user: {
        select: {
          name: true,
          email: true,
        },
      },
    },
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
        productSlug: product?.slug ?? null,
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
      customerName: order.user.name ?? null,
      customerEmail: order.user.email,
    };
  });
}
