import { PrismaPg } from '@prisma/adapter-pg';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PrismaClient } from '@/generated/prisma/client';

const databaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)('database integrity constraints', () => {
  let prisma: PrismaClient;

  beforeAll(() => {
    if (!databaseUrl) throw new Error('TEST_DATABASE_URL is required');
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  it('stores product prices in cents and rejects invalid product values', async () => {
    const suffix = randomUUID();
    const category = await prisma.category.create({
      data: { name: 'Constraints', slug: `constraints-${suffix}` },
    });
    const product = await prisma.product.create({
      data: {
        name: 'Product',
        slug: `product-${suffix}`,
        basePrice: 19990,
        categoryId: category.id,
      },
    });

    try {
      expect(product.basePrice).toBe(19990);
      await expect(
        prisma.product.update({ where: { id: product.id }, data: { stock: -1 } }),
      ).rejects.toThrow();
      await expect(
        prisma.product.update({ where: { id: product.id }, data: { discountPercentage: 101 } }),
      ).rejects.toThrow();
      await expect(
        prisma.product.update({ where: { id: product.id }, data: { basePrice: -100 } }),
      ).rejects.toThrow();
    } finally {
      await prisma.product.delete({ where: { id: product.id } });
      await prisma.category.delete({ where: { id: category.id } });
    }
  });

  it('allows only one primary image per product', async () => {
    const suffix = randomUUID();
    const category = await prisma.category.create({
      data: { name: 'Images', slug: `images-${suffix}` },
    });
    const product = await prisma.product.create({
      data: {
        name: 'Product',
        slug: `images-product-${suffix}`,
        basePrice: 1000,
        categoryId: category.id,
        images: {
          create: [{ imageUrl: 'https://cdn.test/a.png', isPrimary: true }],
        },
      },
    });

    try {
      await expect(
        prisma.productImage.create({
          data: {
            productId: product.id,
            imageUrl: 'https://cdn.test/b.png',
            isPrimary: true,
          },
        }),
      ).rejects.toThrow();
      await expect(
        prisma.productImage.create({
          data: {
            productId: product.id,
            imageUrl: 'https://cdn.test/c.png',
            isPrimary: false,
          },
        }),
      ).resolves.toMatchObject({ isPrimary: false });
    } finally {
      await prisma.productImage.deleteMany({ where: { productId: product.id } });
      await prisma.product.delete({ where: { id: product.id } });
      await prisma.category.delete({ where: { id: category.id } });
    }
  });

  it('rejects review ratings outside 1..5', async () => {
    const suffix = randomUUID();
    const user = await prisma.user.create({
      data: { id: `user-${suffix}`, name: 'Test', email: `user-${suffix}@test.com` },
    });
    const category = await prisma.category.create({
      data: { name: 'Reviews', slug: `reviews-${suffix}` },
    });
    const product = await prisma.product.create({
      data: {
        name: 'Product',
        slug: `reviews-product-${suffix}`,
        basePrice: 1000,
        categoryId: category.id,
      },
    });

    try {
      await expect(
        prisma.review.create({
          data: {
            productId: product.id,
            userId: user.id,
            rating: 6,
            comment: 'invalid',
          },
        }),
      ).rejects.toThrow();
    } finally {
      await prisma.review.deleteMany({ where: { productId: product.id } });
      await prisma.product.delete({ where: { id: product.id } });
      await prisma.category.delete({ where: { id: category.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
  });
});
