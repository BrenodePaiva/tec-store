import type {
  AdminCategory,
  Category,
  CategoryOption,
  CategoryWithProducts,
} from '@/modules/catalog/domain';

import type { CategoryRepository } from '../ports/category-repository';
import type { ImageStorage } from '../ports/image-storage';

const BASE_DATE = new Date('2026-01-01T00:00:00.000Z');

export const makeCategory = (overrides: Partial<Category> = {}): Category => ({
  id: 'category-1',
  name: 'Periféricos',
  slug: 'perifericos',
  description: null,
  imageUrl: null,
  createdAt: BASE_DATE,
  updatedAt: BASE_DATE,
  ...overrides,
});

export function createInMemoryCategoryRepository(seed: Category[] = []) {
  const categories = new Map(seed.map((category) => [category.id, category]));
  const productCounts = new Map<string, number>();
  let sequence = seed.length;

  const repository: CategoryRepository = {
    async findAll() {
      return [...categories.values()].sort((a, b) => a.name.localeCompare(b.name));
    },

    async findBySlug(slug) {
      return [...categories.values()].find((category) => category.slug === slug) ?? null;
    },

    async findWithActiveProducts(slug): Promise<CategoryWithProducts | null> {
      const category = [...categories.values()].find((item) => item.slug === slug);

      return category ? { ...category, products: [] } : null;
    },

    async findAdminList(): Promise<AdminCategory[]> {
      return [...categories.values()].map((category) => ({
        ...category,
        productCount: productCounts.get(category.id) ?? 0,
      }));
    },

    async findOptions(): Promise<CategoryOption[]> {
      return [...categories.values()].map(({ id, name, slug }) => ({ id, name, slug }));
    },

    async findById(id) {
      return categories.get(id) ?? null;
    },

    async existsBySlug(slug) {
      return [...categories.values()].some((category) => category.slug === slug);
    },

    async create(input) {
      sequence += 1;
      const category: Category = {
        ...input,
        id: `category-${sequence}`,
        createdAt: BASE_DATE,
        updatedAt: BASE_DATE,
      };

      categories.set(category.id, category);

      return category;
    },

    async update(id, input) {
      const current = categories.get(id);

      if (!current) {
        throw new Error(`Category ${id} not found`);
      }

      const category: Category = { ...current, ...input, updatedAt: new Date() };
      categories.set(id, category);

      return category;
    },

    async delete(id) {
      categories.delete(id);
    },

    async countProducts(categoryId) {
      return productCounts.get(categoryId) ?? 0;
    },

    async isImageInUse(imageUrl) {
      return [...categories.values()].some((category) => category.imageUrl === imageUrl);
    },
  };

  return { repository, categories, productCounts };
}

export function createInMemoryImageStorage(options: { failDelete?: boolean } = {}) {
  const deleted: string[] = [];
  const managedPrefix = 'https://cdn.test/';

  const storage: ImageStorage = {
    isManagedUrl(url) {
      return url.startsWith(managedPrefix);
    },

    async createPresignedUpload({ contentType }) {
      return {
        uploadUrl: `https://upload.test/${contentType}`,
        publicUrl: `${managedPrefix}${contentType}`,
      };
    },

    async delete(url) {
      if (!url.startsWith(managedPrefix)) {
        return false;
      }

      if (options.failDelete) {
        throw new Error('storage unavailable');
      }

      deleted.push(url);

      return true;
    },
  };

  return { storage, deleted };
}
