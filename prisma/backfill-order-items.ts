import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

type LegacyOrderItem = {
  productId: string;
  quantity: number;
  unitPrice?: number;
  discountPercentage?: number;
};

type LegacyMetadata = {
  items?: LegacyOrderItem[];
} | null;

const FALLBACK_PRODUCT_NAME = 'Produto indisponível';

async function main() {
  const orders = await prisma.order.findMany({
    where: { orderItems: { none: {} } },
    select: {
      id: true,
      amount: true,
      createdAt: true,
      metadata: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  if (orders.length === 0) {
    console.log('Nenhum pedido pendente de backfill.');
    return;
  }

  const productIds = new Set<string>();
  for (const order of orders) {
    const metadata = order.metadata as LegacyMetadata;
    metadata?.items?.forEach((item) => productIds.add(item.productId));
  }

  const products = productIds.size
    ? await prisma.product.findMany({
        where: { id: { in: [...productIds] } },
        include: { images: true },
      })
    : [];

  const productMap = new Map(products.map((product) => [product.id, product]));

  let createdItems = 0;
  let skippedOrders = 0;

  for (const order of orders) {
    const metadata = order.metadata as LegacyMetadata;
    const legacyItems = metadata?.items ?? [];

    if (legacyItems.length === 0) {
      skippedOrders += 1;
      console.warn(`Pedido ${order.id} sem itens no metadata; ignorado.`);
      continue;
    }

    const items = legacyItems.map((item) => {
      const product = productMap.get(item.productId);
      const primaryImage = product?.images.find((image) => image.isPrimary) ?? product?.images[0];
      const unitPrice = item.unitPrice ?? 0;

      return {
        orderId: order.id,
        productId: product ? product.id : null,
        productName: product?.name ?? FALLBACK_PRODUCT_NAME,
        productSlug: product?.slug ?? null,
        productImageUrl: primaryImage?.imageUrl ?? null,
        quantity: item.quantity,
        unitPrice,
        discountPercentage: item.discountPercentage ?? 0,
        subtotal: unitPrice * item.quantity,
        createdAt: order.createdAt,
      };
    });

    const total = items.reduce((sum, item) => sum + item.subtotal, 0);

    if (total !== order.amount) {
      console.warn(
        `Pedido ${order.id}: soma dos itens (${total}) difere do total do pedido (${order.amount}).`,
      );
    }

    await prisma.orderItem.createMany({ data: items });
    createdItems += items.length;
  }

  console.log(
    `Backfill concluído: ${createdItems} itens criados em ${orders.length - skippedOrders} pedidos` +
      (skippedOrders ? ` (${skippedOrders} ignorados).` : '.'),
  );
}

main()
  .catch((error) => {
    console.error('Erro ao executar backfill de itens de pedido:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
