import type { ImageCleanup } from '@/modules/catalog/domain/image';
import { DomainError } from '@/shared/domain/errors';

import { cleanupProductImages } from './cleanup-product-images';
import type { ProductUseCaseDeps } from './create-product';

export type DeleteProductResult = {
  imageCleanup: ImageCleanup;
};

export async function deleteProduct(
  { productRepository, categoryRepository, imageStorage }: ProductUseCaseDeps,
  id: string,
): Promise<DeleteProductResult> {
  const product = await productRepository.findById(id);

  if (!product) {
    throw new DomainError(
      'PRODUCT_NOT_FOUND',
      'Produto não encontrado. Atualize a página e tente novamente.',
    );
  }

  await productRepository.delete(product.id);

  const imageCleanup = await cleanupProductImages(
    productRepository,
    categoryRepository,
    imageStorage,
    product.images.map((image) => image.imageUrl),
  );

  return { imageCleanup };
}
