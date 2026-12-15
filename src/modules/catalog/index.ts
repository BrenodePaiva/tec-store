import 'server-only';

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
import { createCategory as createCategoryUseCase } from './application/use-cases/create-category';
import { createCategoryUploadUrl as createCategoryUploadUrlUseCase } from './application/use-cases/create-category-upload-url';
import { createProduct as createProductUseCase } from './application/use-cases/create-product';
import { createProductUploadUrl as createProductUploadUrlUseCase } from './application/use-cases/create-product-upload-url';
import { deleteCategory as deleteCategoryUseCase } from './application/use-cases/delete-category';
import { deleteCategoryDraftImage as deleteCategoryDraftImageUseCase } from './application/use-cases/delete-category-draft-image';
import { deleteProduct as deleteProductUseCase } from './application/use-cases/delete-product';
import { deleteProductDraftImage as deleteProductDraftImageUseCase } from './application/use-cases/delete-product-draft-image';
import { updateCategory as updateCategoryUseCase } from './application/use-cases/update-category';
import { updateProduct as updateProductUseCase } from './application/use-cases/update-product';
import { prismaCategoryRepository } from './infrastructure/prisma/prisma-category-repository';
import { prismaProductRepository } from './infrastructure/prisma/prisma-product-repository';
import { s3CategoryImageStorage } from './infrastructure/s3/s3-category-image-storage';

const deps = {
  productRepository: prismaProductRepository,
  categoryRepository: prismaCategoryRepository,
  imageStorage: s3CategoryImageStorage,
};

export const getProducts = () => getProductsQuery({ productRepository: deps.productRepository });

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

export const getAdminProducts = (params?: GetAdminProductsParams) =>
  getAdminProductsQuery({ productRepository: deps.productRepository }, params);

export const getCategories = () =>
  getCategoriesQuery({ categoryRepository: deps.categoryRepository });

export const getCategoryBySlug = (slug: string) =>
  getCategoryBySlugQuery({ categoryRepository: deps.categoryRepository }, slug);

export const getCategoryWithProducts = (slug: string) =>
  getCategoryWithProductsQuery({ categoryRepository: deps.categoryRepository }, slug);

export const getAdminCategories = () =>
  getAdminCategoriesQuery({ categoryRepository: deps.categoryRepository });

export const getAdminCategoryOptions = () =>
  getAdminCategoryOptionsQuery({ categoryRepository: deps.categoryRepository });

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
  UpdateCategoryInput,
  UpdateCategoryResult,
} from './application/use-cases/update-category';
