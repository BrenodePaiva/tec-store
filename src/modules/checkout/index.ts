import 'server-only';

import { getServerEnv } from '@/lib/env';
import { logger } from '@/lib/logger';
import { findActiveProductsByIds } from '@/modules/catalog';

import { createCheckoutSession as createCheckoutSessionUseCase } from './application/use-cases/create-checkout-session';
import { resolveCheckoutUrls } from './infrastructure/config/checkout-urls';
import { prismaCheckoutOrderRepository } from './infrastructure/prisma/prisma-checkout-order-repository';
import { prismaStripeCustomerRepository } from './infrastructure/prisma/prisma-customer-repository';
import { stripeCheckoutSessionGateway } from './infrastructure/stripe/stripe-checkout-session-gateway';

const deps = {
  catalogProductReader: {
    findActiveByIds: findActiveProductsByIds,
  },
  customerRepository: prismaStripeCustomerRepository,
  orderRepository: prismaCheckoutOrderRepository,
  sessionGateway: stripeCheckoutSessionGateway,
  logger: logger.with({ flow: 'checkout' }),
};

export const createCheckoutSession = (
  input: Parameters<typeof createCheckoutSessionUseCase>[1],
) => {
  const serverEnv = getServerEnv();

  return createCheckoutSessionUseCase(
    {
      ...deps,
      checkoutUrls: resolveCheckoutUrls({
        APP_URL: serverEnv.APP_URL,
        BETTER_AUTH_URL: serverEnv.BETTER_AUTH_URL,
      }),
    },
    input,
  );
};

export * from './domain';
export type {
  CreateCheckoutSessionInput,
  CreateCheckoutSessionResult,
} from './application/use-cases/create-checkout-session';
