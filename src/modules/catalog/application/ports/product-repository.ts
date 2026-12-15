import type {
  AdminProduct,
  AdminProductFilters,
  Product,
  ProductWithCategory,
} from '@/modules/catalog/domain';
import type { Money } from '@/shared/domain/money';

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

export type SearchActiveProductsInput = {
  query: string;
  limit?: number;
};

export type ProductImageWriteData = {
  imageUrl: string;
  alt: string | null;
  isPrimary: boolean;
};

export type ProductWriteData = {
  name: string;
  slug: string;
  description: string | null;
  basePrice: Money;
  discountPercentage: number;
  stock: number;
  isActive: boolean;
  categoryId: string;
  images: ProductImageWriteData[];
};

/**
 * Read-side port for the catalog. Implementations may use Prisma, an HTTP API
 * or an in-memory fake; the application layer only knows these methods.
 */
export interface ProductRepository {
  findAllActive(input?: { limit?: number }): Promise<Product[]>;
  searchActive(input: SearchActiveProductsInput): Promise<Product[]>;
  findBySlug(slug: string): Promise<ProductWithCategory | null>;
  findDiscounted(input: { limit?: number }): Promise<Product[]>;
  findRecommended(input: FindRecommendedProductsInput): Promise<Product[]>;
  countAdmin(filters: AdminProductFilters): Promise<number>;
  findAdmin(input: FindAdminProductsInput): Promise<AdminProduct[]>;
  findById(id: string): Promise<Product | null>;
  findActiveByIds(ids: string[]): Promise<Product[]>;
  existsBySlug(slug: string): Promise<boolean>;
  /**
   * Persists the product and enqueues its Stripe sync outbox operation in the
   * same transaction. Implementations must not leave the product mutated
   * without a matching outbox row.
   */
  create(input: ProductWriteData): Promise<Product>;
  update(id: string, input: ProductWriteData): Promise<Product>;
  delete(id: string): Promise<void>;
  updateStripePriceId(id: string, stripePriceId: string): Promise<void>;
  isImageInUse(imageUrl: string): Promise<boolean>;
  listAllImageUrls(): Promise<string[]>;
}
