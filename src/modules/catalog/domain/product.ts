import type { Money } from '@/shared/domain/money';

export type ProductImage = {
  id: string;
  imageUrl: string;
  alt: string | null;
  isPrimary: boolean;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  basePrice: Money;
  discountPercentage: number;
  stock: number;
  isActive: boolean;
  stripePriceId: string | null;
  categoryId: string;
  images: ProductImage[];
  createdAt: Date;
  updatedAt: Date;
};
