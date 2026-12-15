import 'server-only';

import { requireAdmin } from '@/lib/auth-guard';
import { logger } from '@/lib/logger';

import {
  getAdminCategories as getAdminCategoriesQuery,
  getAdminCategoryOptions as getAdminCategoryOptionsQuery,
} from './application/queries/get-admin-categories';
import {
  ADMIN_PRODUCTS_PAGE_SIZE,
  getAdminProducts as getAdminProductsQuery,
  type GetAdminProductsParams,
} from './application/queries/get-admin-products';
import { getCategories as getCategoriesQuery } from './application/queries/get-categories';
import { getCategoryBySlug as getCategoryBySlugQuery } from './application/queries/get-category-by-slug';
import { getCategoryWithProducts as getCategoryWithProductsQuery } from './application/queries/get-category-with-products';
import { getDiscountedProducts as getDiscountedProductsQuery } from './application/queries/get-discounted-products';
import { getProductWithImages as getProductWithImagesQuery } from './application/queries/get-product-with-images';
import { getProducts as getProductsQuery } from './application/queries/get-products';
import { getRecommendedProducts as getRecommendedProductsQuery } from './application/queries/get-recommended-products';
import { searchProducts as searchProductsQuery } from './application/queries/search-products';
import { cleanupOrphanedImages as cleanupOrphanedImagesUseCase } from './application/use-cases/cleanup-orphaned-images';
import { createCategory as createCategoryUseCase } from './application/use-cases/create-category';
import { createCategoryUploadUrl as createCategoryUploadUrlUseCase } from './application/use-cases/create-category-upload-url';
import { createProduct as createProductUseCase } from './application/use-cases/create-product';
import { createProductUploadUrl as createProductUploadUrlUseCase } from './application/use-cases/create-product-upload-url';
import { deleteCategory as deleteCategoryUseCase } from './application/use-cases/delete-category';
import { deleteCategoryDraftImage as deleteCategoryDraftImageUseCase } from './application/use-cases/delete-category-draft-image';
import { deleteProduct as deleteProductUseCase } from './application/use-cases/delete-product';
import { deleteProductDraftImage as deleteProductDraftImageUseCase } from './application/use-cases/delete-product-draft-image';
import { drainStripeSyncOutbox as drainStripeSyncOutboxUseCase } from './application/use-cases/process-stripe-sync-outbox';
import { processStripeSyncOutbox as processStripeSyncOutboxUseCase } from './application/use-cases/process-stripe-sync-outbox';
import {
  requestAllActiveProductsStripeSync as requestAllActiveProductsStripeSyncUseCase,
  requestProductStripeSync as requestProductStripeSyncUseCase,
} from './application/use-cases/request-stripe-sync';
import { retryStripeSyncOperation as retryStripeSyncOperationUseCase } from './application/use-cases/retry-stripe-sync-operation';
import { updateCategory as updateCategoryUseCase } from './application/use-cases/update-category';
import { updateProduct as updateProductUseCase } from './application/use-cases/update-product';
import { prismaCategoryRepository } from './infrastructure/prisma/prisma-category-repository';
import { prismaProductRepository } from './infrastructure/prisma/prisma-product-repository';
import { prismaStripeSyncOutboxRepository } from './infrastructure/prisma/prisma-stripe-sync-outbox-repository';
import { s3CategoryImageStorage } from './infrastructure/s3/s3-category-image-storage';
import { stripeCatalogGateway } from './infrastructure/stripe/stripe-catalog-gateway';

const deps = {
  productRepository: prismaProductRepository,
  categoryRepository: prismaCategoryRepository,
  imageStorage: s3CategoryImageStorage,
};

const stripeSyncDeps = {
  outboxRepository: prismaStripeSyncOutboxRepository,
  productRepository: prismaProductRepository,
  stripeGateway: stripeCatalogGateway,
  logger: logger.with({ flow: 'stripe-sync' }),
};

export const getProducts = (options?: { limit?: number }) =>
  getProductsQuery({ productRepository: deps.productRepository }, options);

export const searchProducts = (query: string, options?: { limit?: number }) =>
  searchProductsQuery({ productRepository: deps.productRepository }, { query, ...options });

export const getProductWithImages = (slug: string) =>
  getProductWithImagesQuery({ productRepository: deps.productRepository }, slug);

export const findActiveProductsByIds = (ids: string[]) =>
  deps.productRepository.findActiveByIds(ids);

export const getDiscountedProducts = (options?: { limit?: number }) =>
  getDiscountedProductsQuery({ productRepository: deps.productRepository }, options);

export const getRecommendedProducts = (input: {
  categoryId: string;
  excludeSlug: string;
  limit?: number;
}) =>
  getRecommendedProductsQuery(
    { productRepository: deps.productRepository },
    { ...input, limit: input.limit ?? 6 },
  );

export const getAdminProducts = async (params?: GetAdminProductsParams) => {
  await requireAdmin();

  return getAdminProductsQuery({ productRepository: deps.productRepository }, params);
};

export const getCategories = () =>
  getCategoriesQuery({ categoryRepository: deps.categoryRepository });

export const getCategoryBySlug = (slug: string) =>
  getCategoryBySlugQuery({ categoryRepository: deps.categoryRepository }, slug);

export const getCategoryWithProducts = (slug: string, options?: { limit?: number }) =>
  getCategoryWithProductsQuery({ categoryRepository: deps.categoryRepository }, slug, options);

export const getAdminCategories = async () => {
  await requireAdmin();

  return getAdminCategoriesQuery({ categoryRepository: deps.categoryRepository });
};

export const getAdminCategoryOptions = async () => {
  await requireAdmin();

  return getAdminCategoryOptionsQuery({ categoryRepository: deps.categoryRepository });
};

export const createProduct = (input: Parameters<typeof createProductUseCase>[1]) =>
  createProductUseCase(deps, input);

export const updateProduct = (input: Parameters<typeof updateProductUseCase>[1]) =>
  updateProductUseCase(deps, input);

export const deleteProduct = (id: string) => deleteProductUseCase(deps, id);

export const createProductUploadUrl = (
  input: Parameters<typeof createProductUploadUrlUseCase>[1],
) => createProductUploadUrlUseCase(deps, input);

export const deleteProductDraftImage = (publicUrl: string) =>
  deleteProductDraftImageUseCase(deps, publicUrl);

export const createCategory = (input: Parameters<typeof createCategoryUseCase>[1]) =>
  createCategoryUseCase(deps, input);

export const updateCategory = (input: Parameters<typeof updateCategoryUseCase>[1]) =>
  updateCategoryUseCase(deps, input);

export const deleteCategory = (id: string) => deleteCategoryUseCase(deps, id);

export const deleteCategoryDraftImage = (publicUrl: string) =>
  deleteCategoryDraftImageUseCase(deps, publicUrl);

export const createCategoryUploadUrl = (
  input: Parameters<typeof createCategoryUploadUrlUseCase>[1],
) => createCategoryUploadUrlUseCase(deps, input);

export const requestProductStripeSync = (productId: string) => {
  const productRepository = deps.productRepository;

  return requestProductStripeSyncUseCase(
    { productRepository, outboxRepository: prismaStripeSyncOutboxRepository },
    productId,
  );
};

export const requestAllActiveProductsStripeSync = () =>
  requestAllActiveProductsStripeSyncUseCase({
    productRepository: deps.productRepository,
    outboxRepository: prismaStripeSyncOutboxRepository,
  });

export const processStripeSyncOutbox = (
  options?: Parameters<typeof processStripeSyncOutboxUseCase>[1],
) => processStripeSyncOutboxUseCase(stripeSyncDeps, options);

export const drainStripeSyncOutbox = (
  options?: Parameters<typeof drainStripeSyncOutboxUseCase>[1],
) => drainStripeSyncOutboxUseCase(stripeSyncDeps, options);

export const retryStripeSyncOperation = (id: string) =>
  retryStripeSyncOperationUseCase(stripeSyncDeps, id);

export const listStripeSyncOutbox = (options?: { limit?: number }) =>
  prismaStripeSyncOutboxRepository.listRecent(options);

export const cleanupOrphanedImages = (
  options?: Parameters<typeof cleanupOrphanedImagesUseCase>[1],
) =>
  cleanupOrphanedImagesUseCase(
    {
      productRepository: deps.productRepository,
      categoryRepository: deps.categoryRepository,
      imageStorage: deps.imageStorage,
      logger: logger.with({ flow: 'image-cleanup' }),
    },
    options,
  );

export { ADMIN_PRODUCTS_PAGE_SIZE };
export {
  hasActiveFilters,
  parseAdminProductFilters,
  parseAdminProductsPage,
} from './application/filters';

export * from './domain';
export type {
  AdminProductsPage,
  GetAdminProductsParams,
} from './application/queries/get-admin-products';
export type { CreateCategoryInput } from './application/use-cases/create-category';
export type { CreateProductInput } from './application/use-cases/create-product';
export type {
  UpdateProductInput,
  UpdateProductResult,
} from './application/use-cases/update-product';
export type { CreateProductUploadUrlInput } from './application/use-cases/create-product-upload-url';
export type {
  ProductImageWriteData,
  ProductWriteData,
} from './application/ports/product-repository';
export type { CreateCategoryUploadUrlInput } from './application/use-cases/create-category-upload-url';
export type { DeleteCategoryResult } from './application/use-cases/delete-category';
export type { DeleteProductResult } from './application/use-cases/delete-product';
export type {
  StripeSyncOutboxEntry,
  StripeSyncOperation,
  StripeSyncStatus,
} from './application/ports/stripe-sync-outbox-repository';
export type { StripeSyncOutboxSummary } from './application/use-cases/process-stripe-sync-outbox';
export type { CleanupOrphanedImagesResult } from './application/use-cases/cleanup-orphaned-images';
export type {
  UpdateCategoryInput,
  UpdateCategoryResult,
} from './application/use-cases/update-category';
