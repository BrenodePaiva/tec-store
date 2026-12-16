import type {
  AdminCategory,
  Category,
  CategoryOption,
  CategoryWithProducts,
} from '@/modules/catalog/domain';

export type CategoryWriteData = {
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
};

export interface CategoryRepository {
  findAll(): Promise<Category[]>;
  findBySlug(slug: string): Promise<Category | null>;
  findWithActiveProducts(
    slug: string,
    input?: { limit?: number },
  ): Promise<CategoryWithProducts | null>;
  findAdminList(): Promise<AdminCategory[]>;
  findOptions(): Promise<CategoryOption[]>;
  findById(id: string): Promise<Category | null>;
  existsBySlug(slug: string): Promise<boolean>;
  create(input: CategoryWriteData): Promise<Category>;
  update(id: string, input: CategoryWriteData): Promise<Category>;
  delete(id: string): Promise<void>;
  countProducts(categoryId: string): Promise<number>;
  isImageInUse(imageUrl: string): Promise<boolean>;
  listAllImageUrls(): Promise<string[]>;
}
