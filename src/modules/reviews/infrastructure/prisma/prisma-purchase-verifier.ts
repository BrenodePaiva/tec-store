import 'server-only';

import { prisma } from '@/lib/prisma';

import type { PaidOrder, PurchaseVerifier } from '../../application/ports/purchase-verifier';

type OrderMetadata = {
  items?: Array<{ productId?: string }>;
};

function hasProduct(metadata: unknown, productId: string): boolean {
  if (!metadata || typeof metadata !== 'object') {
    return false;
  }

  const items = (metadata as OrderMetadata).items;

  return Array.isArray(items) && items.some((item) => item?.productId === productId);
}

export const prismaPurchaseVerifier: PurchaseVerifier = {
  async findPaidOrderForProduct(userId, productId): Promise<PaidOrder | null> {
    const orders = await prisma.order.findMany({
      where: { userId, status: 'PAID' },
      select: { id: true, metadata: true },
      orderBy: { createdAt: 'desc' },
    });

    const order = orders.find((item) => hasProduct(item.metadata, productId));

    return order ? { orderId: order.id } : null;
  },
};
