import type { Product, ProductImage } from '@/generated/prisma/client';

type ProductRecord = Product & { images: ProductImage[] };

export type ProductWithImages = Omit<ProductRecord, 'basePrice'> & { basePrice: number };

/** Prisma returns `basePrice` as a Decimal, which is not serializable across the RSC/cache boundary. */
export const toProductWithImages = (product: ProductRecord): ProductWithImages => ({
  ...product,
  basePrice: Number(product.basePrice),
});

type Priceable = {
  basePrice: number | Product['basePrice'];
  discountPercentage: number;
};

export const computeDiscountedPrice = (product: Priceable): number => {
  const basePrice = Number(product.basePrice);
  const hasDiscount = product.discountPercentage > 0;
  const finalPrice = hasDiscount ? basePrice * (1 - product.discountPercentage / 100) : basePrice;
  return Math.round(finalPrice * 100) / 100;
};

export const formatPrice = (value: number) =>
  value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
