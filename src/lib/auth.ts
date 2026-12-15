import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { admin } from 'better-auth/plugins';

import { getServerEnv } from '@/lib/env';
import { prisma } from '@/lib/prisma';

const serverEnv = getServerEnv();

// Admin access is granted through the Better Auth admin plugin role. Promote
// admins via seed/ops script only; never expose a self-promotion route.
const trustedOrigins = [
  ...new Set(
    [serverEnv.BETTER_AUTH_URL, serverEnv.APP_URL].filter((origin): origin is string =>
      Boolean(origin),
    ),
  ),
];

export const auth = betterAuth({
  baseURL: serverEnv.BETTER_AUTH_URL,
  trustedOrigins,
  secret: serverEnv.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  socialProviders: {
    google: {
      clientId: serverEnv.GOOGLE_CLIENT_ID,
      clientSecret: serverEnv.GOOGLE_CLIENT_SECRET,
    },
  },
  plugins: [admin()],
});
