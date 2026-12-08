import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { randomUUID } from 'node:crypto';

import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const SAO_PAULO_OFFSET_HOURS = 3;
const DEMO_SEED_MARKER = 'seed-orders';
const DAYS = 90;

const DEMO_USERS: Array<{ email: string; name: string }> = [
  { email: 'ana.demo@fswstore.example.com', name: 'Ana Silva' },
  { email: 'carlos.demo@fswstore.example.com', name: 'Carlos Souza' },
  { email: 'mariana.demo@fswstore.example.com', name: 'Mariana Oliveira' },
  { email: 'joao.demo@fswstore.example.com', name: 'João Santos' },
  { email: 'beatriz.demo@fswstore.example.com', name: 'Beatriz Lima' },
  { email: 'rafael.demo@fswstore.example.com', name: 'Rafael Gomes' },
];

type OrderStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELED' | 'REFUNDED';

type SeedProduct = {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
  discountPercentage: number;
  imageUrl: string | null;
};

type SeedOrderItem = {
  productId: string;
  productName: string;
  productSlug: string;
  productImageUrl: string | null;
  quantity: number;
  unitPrice: number;
  discountPercentage: number;
  subtotal: number;
};

type SeedOrder = {
  userId: string;
  stripeCustomerId: string;
  amount: number;
  status: OrderStatus;
  createdAt: Date;
  items: SeedOrderItem[];
};

/** Deterministic PRNG so repeated runs produce the same shape of data. */
function createRandom(seed: number) {
  let state = seed;

  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const getZonedDateParts = (date: Date) => {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const values: Record<string, string> = {};

  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      values[part.type] = part.value;
    }
  }

  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
  };
};

const pickStatus = (random: () => number): OrderStatus => {
  const value = random();

  if (value < 0.8) return 'PAID';
  if (value < 0.88) return 'FAILED';
  if (value < 0.94) return 'CANCELED';
  if (value < 0.98) return 'PENDING';

  return 'REFUNDED';
};

async function ensureUser(email: string, name: string): Promise<string> {
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return existing.id;

  const created = await prisma.user.create({
    data: { id: randomUUID(), email, name, emailVerified: true },
    select: { id: true },
  });

  return created.id;
}

async function ensureStripeCustomer(userId: string): Promise<string> {
  const existing = await prisma.stripeCustomer.findUnique({
    where: { userId },
    select: { stripeCustomerId: true },
  });
  if (existing) return existing.stripeCustomerId;

  const stripeCustomerId = `cus_demo_${userId}`;

  await prisma.stripeCustomer.create({
    data: { id: randomUUID(), userId, stripeCustomerId },
  });

  return stripeCustomerId;
}

async function loadProducts(): Promise<SeedProduct[]> {
  const products = await prisma.product.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      basePrice: true,
      discountPercentage: true,
      images: { select: { imageUrl: true, isPrimary: true } },
    },
  });

  return products.map((product) => {
    const primaryImage = product.images.find((image) => image.isPrimary) ?? product.images[0];

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      basePrice: Number(product.basePrice),
      discountPercentage: product.discountPercentage,
      imageUrl: primaryImage?.imageUrl ?? null,
    };
  });
}

function buildItem(product: SeedProduct, quantity: number): SeedOrderItem {
  const unitPrice = Math.round(product.basePrice * 100 * (1 - product.discountPercentage / 100));

  return {
    productId: product.id,
    productName: product.name,
    productSlug: product.slug,
    productImageUrl: product.imageUrl,
    quantity,
    unitPrice,
    discountPercentage: product.discountPercentage,
    subtotal: unitPrice * quantity,
  };
}

async function main() {
  const products = await loadProducts();
  if (products.length === 0) {
    throw new Error('Nenhum produto ativo encontrado. Rode `npx prisma db seed` antes.');
  }

  const users: Array<{ id: string; stripeCustomerId: string }> = [];
  for (const demoUser of DEMO_USERS) {
    const id = await ensureUser(demoUser.email, demoUser.name);
    users.push({ id, stripeCustomerId: await ensureStripeCustomer(id) });
  }

  // Idempotente: remove apenas pedidos criados por este seed, preservando os
  // pedidos vinculados às avaliações de demo.
  const removed = await prisma.order.deleteMany({
    where: { metadata: { path: ['demoSeed'], equals: DEMO_SEED_MARKER } },
  });
  if (removed.count > 0) {
    console.log(`${removed.count} pedidos de demo anteriores removidos.`);
  }

  const random = createRandom(20261208);
  const today = getZonedDateParts(new Date());
  const now = Date.now();

  const orders: SeedOrder[] = [];

  for (let offset = DAYS - 1; offset >= 0; offset -= 1) {
    const dayIndex = DAYS - 1 - offset; // 0 = mais antigo
    const dayOfWeek = new Date(
      Date.UTC(today.year, today.month - 1, today.day - offset),
    ).getUTCDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    const trend = 1 + (dayIndex / DAYS) * 1.5;
    const weekdayFactor = isWeekend ? 0.7 : 1;
    const noise = 0.6 + random() * 0.8;
    const orderCount = Math.max(0, Math.round(2 * trend * weekdayFactor * noise));

    for (let index = 0; index < orderCount; index += 1) {
      const user = users[Math.floor(random() * users.length)];
      const status = pickStatus(random);

      const hour = 8 + Math.floor(random() * 14);
      const minute = Math.floor(random() * 60);
      let createdAt = new Date(
        Date.UTC(
          today.year,
          today.month - 1,
          today.day - offset,
          hour + SAO_PAULO_OFFSET_HOURS,
          minute,
        ),
      );

      if (createdAt.getTime() > now) {
        createdAt = new Date(now - Math.floor(random() * 60) * 60_000);
      }

      const itemCount = 1 + Math.floor(random() * 3);
      const chosen = new Set<number>();
      while (chosen.size < Math.min(itemCount, products.length)) {
        chosen.add(Math.floor(random() * products.length));
      }

      const items = [...chosen].map((productIndex) => {
        const quantity = random() < 0.15 ? 2 : 1;
        return buildItem(products[productIndex], quantity);
      });

      const amount = items.reduce((total, item) => total + item.subtotal, 0);

      orders.push({
        userId: user.id,
        stripeCustomerId: user.stripeCustomerId,
        amount,
        status,
        createdAt,
        items,
      });
    }
  }

  // Cria em lotes para não abrir conexões demais no pooler.
  const chunkSize = 10;
  for (let start = 0; start < orders.length; start += chunkSize) {
    const chunk = orders.slice(start, start + chunkSize);

    await Promise.all(
      chunk.map((order) =>
        prisma.order.create({
          data: {
            userId: order.userId,
            stripeCustomerId: order.stripeCustomerId,
            amount: order.amount,
            currency: 'brl',
            status: order.status,
            createdAt: order.createdAt,
            metadata: { demoSeed: DEMO_SEED_MARKER },
            orderItems: { create: order.items },
          },
        }),
      ),
    );
  }

  const byStatus = orders.reduce<Record<string, number>>((counts, order) => {
    counts[order.status] = (counts[order.status] ?? 0) + 1;
    return counts;
  }, {});

  console.log(`Seed de pedidos concluído: ${orders.length} pedidos.`);
  console.log(
    Object.entries(byStatus)
      .map(([status, count]) => `${status}: ${count}`)
      .join(' · '),
  );
}

main()
  .catch((error) => {
    console.error('Erro ao executar seed de pedidos:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
