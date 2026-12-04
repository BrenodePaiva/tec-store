import type {
  AdminProduct,
  AdminProductFilters,
  Product,
  ProductWithCategory,
} from '@/modules/catalog/domain';

export type FindRecommendedProductsInput = {
  categoryId: string;
  excludeSlug: string;
  limit: number;
};

export type FindAdminProductsInput = {
  filters: AdminProductFilters;
  skip: number;
  take: number;
};

/**
 * Read-side port for the catalog. Implementations may use Prisma, an HTTP API
 * or an in-memory fake; the application layer only knows these methods.
 */
export interface ProductRepository {
  findAllActive(): Promise<Product[]>;
  findBySlug(slug: string): Promise<ProductWithCategory | null>;
  findDiscounted(input: { limit?: number }): Promise<Product[]>;
  findRecommended(input: FindRecommendedProductsInput): Promise<Product[]>;
  countAdmin(filters: AdminProductFilters): Promise<number>;
  findAdmin(input: FindAdminProductsInput): Promise<AdminProduct[]>;
}
