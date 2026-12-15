import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PrismaClient } from '@/generated/prisma/client';

const databaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)('catalog search index', () => {
  let prisma: PrismaClient;

  beforeAll(() => {
    if (!databaseUrl) throw new Error('TEST_DATABASE_URL is required');
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  it('creates trigram GIN indexes for active product name and description', async () => {
    const indexes = await prisma.$queryRaw<Array<{ indexname: string }>>`
      SELECT indexname
      FROM pg_indexes
      WHERE schemaname = 'public'
        AND indexname IN ('Product_name_active_trgm_idx', 'Product_description_active_trgm_idx')
      ORDER BY indexname
    `;

    expect(indexes.map((index) => index.indexname)).toEqual([
      'Product_description_active_trgm_idx',
      'Product_name_active_trgm_idx',
    ]);
  });

  it('uses a trigram index for contains searches', async () => {
    const plan = await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL enable_seqscan = off');

      return tx.$queryRawUnsafe<Array<Record<string, unknown>>>(
        `EXPLAIN (FORMAT JSON)
         SELECT "id"
         FROM "Product"
         WHERE "isActive" = true
           AND ("name" ILIKE $1 OR "description" ILIKE $1)`,
        '%mouse%',
      );
    });

    expect(JSON.stringify(plan)).toContain('Product_name_active_trgm_idx');
  });
});
