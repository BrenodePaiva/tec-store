import { money, subtractMoney, zeroMoney, type Money } from '@/shared/domain/money';

export type Priceable = {
  basePrice: Money;
  discountPercentage: number;
};

const normalizePercentage = (value: number): number => Math.min(100, Math.max(0, value));

export const hasDiscount = (product: Priceable): boolean => product.discountPercentage > 0;

/**
 * Final price in cents. Rounding happens once, at the cent, to mirror the value
 * charged by Stripe.
 */
export const computeDiscountedPrice = (product: Priceable): Money => {
  const percentage = normalizePercentage(product.discountPercentage);

  if (percentage === 0) {
    return product.basePrice;
  }

  if (percentage === 100) {
    return zeroMoney(product.basePrice.currency);
  }

  return money(
    Math.round(product.basePrice.amount * (1 - percentage / 100)),
    product.basePrice.currency,
  );
};

export const computeDiscountAmount = (product: Priceable): Money =>
  subtractMoney(product.basePrice, computeDiscountedPrice(product));
