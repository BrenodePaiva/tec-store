import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '@/generated/prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env['DATABASE_URL'];
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }

  // Next runs one Prisma client per build worker. Capping the pool during the
  // build avoids exhausting pooled PostgreSQL connections (e.g. Supabase's
  // session pooler, which limits total clients).
  const isBuildPhase = process.env.NEXT_PHASE === 'phase-production-build';

  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      ...(isBuildPhase ? { max: 1 } : {}),
    }),
  });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
