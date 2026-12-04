import type { ImageCleanup } from '@/modules/catalog/domain/image';
import type { Product } from '@/modules/catalog/domain/product';
import { DomainError } from '@/shared/domain/errors';
import type { Money } from '@/shared/domain/money';

import type { ProductImageWriteData } from '../ports/product-repository';

import { cleanupProductImages } from './cleanup-product-images';
import type { ProductUseCaseDeps } from './create-product';

export type UpdateProductInput = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  basePrice: Money;
  discountPercentage: number;
  stock: number;
  isActive: boolean;
  categoryId: string;
  images: ProductImageWriteData[];
};

export type UpdateProductResult = {
  product: Product;
  slugChanged: boolean;
  imageCleanup: ImageCleanup;
};

const INVALID_IMAGES_MESSAGE = 'Adicione ao menos uma imagem e defina apenas uma como principal.';

export async function updateProduct(
  { productRepository, categoryRepository, imageStorage }: ProductUseCaseDeps,
  input: UpdateProductInput,
): Promise<UpdateProductResult> {
  const current = await productRepository.findById(input.id);

  if (!current) {
    throw new DomainError(
      'PRODUCT_NOT_FOUND',
      'Produto não encontrado. Atualize a página e tente novamente.',
    );
  }

  const category = await categoryRepository.findById(input.categoryId);

  if (!category) {
    throw new DomainError('CATEGORY_NOT_FOUND', 'Categoria não encontrada.');
  }

  const productWithSlug = await productRepository.findBySlug(input.slug);

  if (productWithSlug && productWithSlug.id !== current.id) {
    throw new DomainError('SLUG_TAKEN', 'Já existe um produto com este slug.');
  }

  const images = input.images.map((image) => ({
    imageUrl: image.imageUrl,
    alt: image.alt?.trim() || input.name,
    isPrimary: image.isPrimary,
  }));

  const primaryCount = images.filter((image) => image.isPrimary).length;

  if (images.length === 0 || primaryCount !== 1) {
    throw new DomainError('INVALID_PRODUCT_DATA', INVALID_IMAGES_MESSAGE);
  }

  const currentImageUrls = new Set(current.images.map((image) => image.imageUrl));

  for (const image of images) {
    // Images uploaded before the storage existed (e.g. seeded products) may
    // point elsewhere. Only validate URLs that are actually new.
    if (!currentImageUrls.has(image.imageUrl) && !imageStorage.isManagedUrl(image.imageUrl)) {
      throw new DomainError('IMAGE_NOT_MANAGED', 'A imagem precisa ter sido enviada pela loja.');
    }
  }

  const product = await productRepository.update(current.id, {
    name: input.name,
    slug: input.slug,
    description: input.description ?? null,
    basePrice: input.basePrice,
    discountPercentage: input.discountPercentage,
    stock: input.stock,
    isActive: input.isActive,
    categoryId: input.categoryId,
    images,
  });

  const nextImageUrls = new Set(images.map((image) => image.imageUrl));
  const removedImageUrls = current.images
    .map((image) => image.imageUrl)
    .filter((imageUrl) => !nextImageUrls.has(imageUrl));

  const imageCleanup = await cleanupProductImages(
    productRepository,
    categoryRepository,
    imageStorage,
    removedImageUrls,
  );

  return {
    product,
    slugChanged: current.slug !== product.slug,
    imageCleanup,
  };
}
