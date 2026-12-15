import 'server-only';

import { prisma } from '@/lib/prisma';

import type {
  StripeCustomerRecord,
  StripeCustomerRepository,
} from '../../application/ports/customer-repository';

function toRecord(record: { userId: string; stripeCustomerId: string }): StripeCustomerRecord {
  return {
    userId: record.userId,
    stripeCustomerId: record.stripeCustomerId,
  };
}

export const prismaStripeCustomerRepository: StripeCustomerRepository = {
  async findByUserId(userId) {
    const record = await prisma.stripeCustomer.findUnique({
      where: { userId },
      select: { userId: true, stripeCustomerId: true },
    });

    return record ? toRecord(record) : null;
  },

  async saveIfAbsent(input) {
    await prisma.stripeCustomer.createMany({
      data: [{ userId: input.userId, stripeCustomerId: input.stripeCustomerId }],
      skipDuplicates: true,
    });

    const record = await prisma.stripeCustomer.findUnique({
      where: { userId: input.userId },
      select: { userId: true, stripeCustomerId: true },
    });

    if (!record) {
      throw new Error(`Stripe customer mapping not found for user ${input.userId}`);
    }

    return toRecord(record);
  },
};
