import type { CheckoutProduct } from '../../domain';

/**
 * Read-side port used by checkout to price the cart from active catalog data.
 */
export interface CatalogProductReader {
  findActiveByIds(ids: string[]): Promise<CheckoutProduct[]>;
}
