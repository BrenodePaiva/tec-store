import type { Money } from '@/shared/domain/money';

export type StripeProductSyncInput = {
  productId: string;
  name: string;
  description: string | null;
  basePrice: Money;
  stripePriceId: string | null;
};

export type StripeProductSyncResult = {
  stripePriceId: string;
  skipped: boolean;
  reason: 'created' | 'price_updated' | 'price_unchanged';
};

export type StripeProductArchiveResult = {
  archived: boolean;
  reason: 'archived' | 'not_found';
};

/** Outbound Stripe Catalog port used by the sync outbox processor. */
export interface StripeCatalogGateway {
  syncProduct(input: StripeProductSyncInput): Promise<StripeProductSyncResult>;
  archiveProduct(productId: string): Promise<StripeProductArchiveResult>;
}
