import { DomainError } from '@/shared/domain/errors';

import type { ProductRepository } from '../ports/product-repository';
import type {
  StripeSyncOutboxEntry,
  StripeSyncOperation,
  StripeSyncOutboxRepository,
} from '../ports/stripe-sync-outbox-repository';

export type RequestStripeSyncDeps = {
  productRepository: Pick<ProductRepository, 'findAllActive' | 'findById'>;
  outboxRepository: StripeSyncOutboxRepository;
};

export async function requestProductStripeSync(
  { productRepository, outboxRepository }: RequestStripeSyncDeps,
  productId: string,
): Promise<StripeSyncOutboxEntry> {
  const product = await productRepository.findById(productId);

  if (!product) {
    throw new DomainError('PRODUCT_NOT_FOUND', 'Produto não encontrado.');
  }

  return outboxRepository.enqueue({ productId, operation: 'SYNC' });
}

export async function requestArchiveProductInStripe(
  { outboxRepository }: Pick<RequestStripeSyncDeps, 'outboxRepository'>,
  productId: string,
): Promise<StripeSyncOutboxEntry> {
  return outboxRepository.enqueue({ productId, operation: 'ARCHIVE' });
}

export async function requestAllActiveProductsStripeSync({
  productRepository,
  outboxRepository,
}: RequestStripeSyncDeps): Promise<StripeSyncOutboxEntry[]> {
  const products = await productRepository.findAllActive();
  const entries: StripeSyncOutboxEntry[] = [];

  for (const product of products) {
    entries.push(await outboxRepository.enqueue({ productId: product.id, operation: 'SYNC' }));
  }

  return entries;
}

export type { StripeSyncOperation };
