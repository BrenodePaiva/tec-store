import type {
  AdminCategory,
  Category,
  CategoryOption,
  CategoryWithProducts,
  Product,
} from '@/modules/catalog/domain';
import { money } from '@/shared/domain/money';

import type { CategoryRepository } from '../ports/category-repository';
import type { ImageStorage, ManagedObject } from '../ports/image-storage';
import type { ProductRepository } from '../ports/product-repository';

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

export const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 'product-1',
  name: 'Teclado Mecânico',
  slug: 'teclado-mecanico',
  description: null,
  basePrice: money(19990),
  discountPercentage: 0,
  stock: 5,
  isActive: true,
  stripePriceId: null,
  categoryId: 'category-1',
  images: [
    {
      id: 'image-1',
      imageUrl: 'https://cdn.test/product.webp',
      alt: 'Teclado Mecânico',
      isPrimary: true,
    },
  ],
  rating: { average: 0, count: 0 },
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

    async listAllImageUrls() {
      return [...categories.values()]
        .map((category) => category.imageUrl)
        .filter((imageUrl): imageUrl is string => Boolean(imageUrl));
    },
  };

  return { repository, categories, productCounts };
}

export function createInMemoryProductRepository(seed: Product[] = []) {
  const products = new Map(seed.map((product) => [product.id, product]));
  let sequence = seed.length;

  const repository: ProductRepository = {
    async findAllActive({ limit } = {}) {
      const active = [...products.values()].filter((product) => product.isActive);

      return limit ? active.slice(0, limit) : active;
    },

    async searchActive({ query, limit }) {
      const terms = query.toLowerCase().split(/\s+/).filter(Boolean);

      const matches = [...products.values()]
        .filter((product) => product.isActive)
        .filter((product) => {
          const haystack = `${product.name} ${product.description ?? ''}`.toLowerCase();
          return terms.every((term) => haystack.includes(term));
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

      return limit ? matches.slice(0, limit) : matches;
    },

    async findBySlug(slug) {
      const product = [...products.values()].find((item) => item.slug === slug);

      if (!product) {
        return null;
      }

      return {
        ...product,
        category: { id: product.categoryId, name: 'Categoria', slug: 'categoria' },
      };
    },

    async findDiscounted() {
      return [...products.values()].filter(
        (product) => product.isActive && product.discountPercentage > 0,
      );
    },

    async findRecommended() {
      return [];
    },

    async countAdmin() {
      return 0;
    },

    async findAdmin() {
      return [];
    },

    async findById(id) {
      return products.get(id) ?? null;
    },

    async findActiveByIds(ids) {
      return [...products.values()].filter(
        (product) => product.isActive && ids.includes(product.id),
      );
    },

    async existsBySlug(slug) {
      return [...products.values()].some((product) => product.slug === slug);
    },

    async create(input) {
      sequence += 1;
      const now = new Date();

      const product: Product = {
        id: `product-${sequence}`,
        name: input.name,
        slug: input.slug,
        description: input.description,
        basePrice: input.basePrice,
        discountPercentage: input.discountPercentage,
        stock: input.stock,
        isActive: input.isActive,
        stripePriceId: null,
        categoryId: input.categoryId,
        images: input.images.map((image, index) => ({
          id: `image-${sequence}-${index}`,
          imageUrl: image.imageUrl,
          alt: image.alt,
          isPrimary: image.isPrimary,
        })),
        rating: { average: 0, count: 0 },
        createdAt: now,
        updatedAt: now,
      };

      products.set(product.id, product);

      return product;
    },

    async update(id, input) {
      const current = products.get(id);

      if (!current) {
        throw new Error(`Product ${id} not found`);
      }

      const product: Product = {
        ...current,
        name: input.name,
        slug: input.slug,
        description: input.description,
        basePrice: input.basePrice,
        discountPercentage: input.discountPercentage,
        stock: input.stock,
        isActive: input.isActive,
        categoryId: input.categoryId,
        images: input.images.map((image, index) => ({
          id: `image-${id}-${index}`,
          imageUrl: image.imageUrl,
          alt: image.alt,
          isPrimary: image.isPrimary,
        })),
        updatedAt: new Date(),
      };

      products.set(id, product);

      return product;
    },

    async delete(id) {
      if (!products.delete(id)) {
        throw new Error(`Product ${id} not found`);
      }
    },

    async updateStripePriceId(id, stripePriceId) {
      const current = products.get(id);

      if (!current) {
        throw new Error(`Product ${id} not found`);
      }

      products.set(id, { ...current, stripePriceId, updatedAt: new Date() });
    },

    async isImageInUse(imageUrl) {
      return [...products.values()].some((product) =>
        product.images.some((image) => image.imageUrl === imageUrl),
      );
    },

    async listAllImageUrls() {
      return [...products.values()].flatMap((product) =>
        product.images.map((image) => image.imageUrl),
      );
    },
  };

  return { repository, products };
}

export function createInMemoryImageStorage(
  options: {
    failDelete?: boolean;
    objects?: Array<{ url: string; lastModified: Date }>;
  } = {},
) {
  const deleted: string[] = [];
  const managedPrefix = 'https://cdn.test/';
  const objects: ManagedObject[] = (options.objects ?? []).map((object) => ({
    key: object.url.replace(managedPrefix, ''),
    url: object.url,
    lastModified: object.lastModified,
  }));

  const storage: ImageStorage = {
    isManagedUrl(url) {
      return url.startsWith(managedPrefix);
    },

    async createPresignedUpload({ contentType }) {
      return {
        uploadUrl: 'https://upload.test/presigned-post',
        fields: {
          key: `uploads/${contentType}`,
          'Content-Type': contentType,
          policy: 'signed-policy',
        },
        publicUrl: `${managedPrefix}${contentType}`,
      };
    },

    async listManagedObjects() {
      return [...objects];
    },

    async delete(url) {
      if (!url.startsWith(managedPrefix)) {
        return false;
      }

      if (options.failDelete) {
        throw new Error('storage unavailable');
      }

      const index = objects.findIndex((object) => object.url === url);
      if (index !== -1) objects.splice(index, 1);

      deleted.push(url);

      return true;
    },
  };

  return { storage, deleted, objects };
}
