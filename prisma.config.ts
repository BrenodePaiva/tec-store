import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Prisma CLI (migrations/introspection) uses the session/direct connection.
    // The runtime Prisma Client keeps using the pooled `DATABASE_URL` in
    // `src/lib/prisma.ts`.
    url: process.env.DIRECT_URL ?? env('DATABASE_URL'),
  },
});
