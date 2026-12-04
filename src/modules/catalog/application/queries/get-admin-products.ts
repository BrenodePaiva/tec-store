import type { AdminProductFilters } from '@/modules/catalog/domain/filters';
import type { AdminProduct } from '@/modules/catalog/domain/read-models';

import type { ProductQueryDeps } from './product-deps';

export const ADMIN_PRODUCTS_PAGE_SIZE = 10;

export type AdminProductsPage = {
  products: AdminProduct[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type GetAdminProductsParams = {
  page?: number;
  pageSize?: number;
} & AdminProductFilters;

/** Admin listing: includes inactive products and is intentionally not cached. */
export async function getAdminProducts(
  { productRepository }: ProductQueryDeps,
  { page = 1, pageSize = ADMIN_PRODUCTS_PAGE_SIZE, ...filters }: GetAdminProductsParams = {},
): Promise<AdminProductsPage> {
  const total = await productRepository.countAdmin(filters);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);

  const products = await productRepository.findAdmin({
    filters,
    skip: (currentPage - 1) * pageSize,
    take: pageSize,
  });

  return {
    products,
    total,
    page: currentPage,
    pageSize,
    totalPages,
  };
}
