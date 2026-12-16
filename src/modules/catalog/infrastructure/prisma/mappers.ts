import type { Prisma } from '@/generated/prisma/client';
import type {
  AdminCategory,
  Category,
  CategoryWithProducts,
  Product,
  ProductImage,
  ProductWithCategory,
} from '@/modules/catalog/domain';
import { money, type Money } from '@/shared/domain/money';

type ProductRecord = Prisma.ProductGetPayload<{ include: { images: true } }>;
type ProductWithCategoryRecord = Prisma.ProductGetPayload<{
  include: { images: true; category: true };
}>;
type CategoryRecord = Prisma.CategoryGetPayload<Prisma.CategoryDefaultArgs>;
type CategoryWithProductsRecord = Prisma.CategoryGetPayload<{
  include: { products: { include: { images: true } } };
}>;
type AdminCategoryRecord = Prisma.CategoryGetPayload<{
  include: { _count: { select: { products: true } } };
}>;

/** Prisma stores product prices as integer centavos; the domain uses Money. */
export const toMoney = (value: number): Money => money(value);

const toProductImage = (image: ProductRecord['images'][number]): ProductImage => ({
  id: image.id,
  imageUrl: image.imageUrl,
  alt: image.alt,
  isPrimary: image.isPrimary,
});

export const toProduct = (record: ProductRecord): Product => ({
  id: record.id,
  name: record.name,
  slug: record.slug,
  description: record.description,
  basePrice: toMoney(record.basePrice),
  discountPercentage: record.discountPercentage,
  stock: record.stock,
  isActive: record.isActive,
  stripePriceId: record.stripePriceId,
  categoryId: record.categoryId,
  images: record.images.map(toProductImage),
  rating: {
    average: record.ratingAverage,
    count: record.ratingCount,
  },
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});

export const toProductWithCategory = (record: ProductWithCategoryRecord): ProductWithCategory => ({
  ...toProduct(record),
  category: {
    id: record.category.id,
    name: record.category.name,
    slug: record.category.slug,
  },
});

export const toCategory = (record: CategoryRecord): Category => ({
  id: record.id,
  name: record.name,
  slug: record.slug,
  description: record.description,
  imageUrl: record.imageUrl,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});

export const toCategoryWithProducts = (
  record: CategoryWithProductsRecord,
): CategoryWithProducts => ({
  ...toCategory(record),
  products: record.products.map(toProduct),
});

export const toAdminCategory = (record: AdminCategoryRecord): AdminCategory => ({
  ...toCategory(record),
  productCount: record._count.products,
});
