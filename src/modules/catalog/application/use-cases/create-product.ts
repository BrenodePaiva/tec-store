import type { Product } from '@/modules/catalog/domain/product';
import { DomainError } from '@/shared/domain/errors';
import type { Money } from '@/shared/domain/money';

import type { CategoryRepository } from '../ports/category-repository';
import type { ImageStorage } from '../ports/image-storage';
import type { ProductImageWriteData } from '../ports/product-repository';
import type { ProductRepository } from '../ports/product-repository';

export type CreateProductInput = {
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

export type ProductUseCaseDeps = {
  productRepository: ProductRepository;
  categoryRepository: CategoryRepository;
  imageStorage: ImageStorage;
};

const INVALID_IMAGES_MESSAGE = 'Adicione ao menos uma imagem e defina apenas uma como principal.';

export async function createProduct(
  { productRepository, categoryRepository, imageStorage }: ProductUseCaseDeps,
  input: CreateProductInput,
): Promise<Product> {
  const category = await categoryRepository.findById(input.categoryId);

  if (!category) {
    throw new DomainError('CATEGORY_NOT_FOUND', 'Categoria não encontrada.');
  }

  if (await productRepository.existsBySlug(input.slug)) {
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

  for (const image of images) {
    if (!imageStorage.isManagedUrl(image.imageUrl)) {
      throw new DomainError('IMAGE_NOT_MANAGED', 'A imagem precisa ter sido enviada pela loja.');
    }
  }

  return productRepository.create({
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
}
