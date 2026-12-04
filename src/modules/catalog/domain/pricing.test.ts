import { describe, expect, it } from 'vitest';

import {
  computeDiscountAmount,
  computeDiscountedPrice,
  hasDiscount,
} from '@/modules/catalog/domain/pricing';
import { money } from '@/shared/domain/money';

describe('catalog pricing', () => {
  it('returns the base price when there is no discount', () => {
    const product = { basePrice: money(19990), discountPercentage: 0 };

    expect(hasDiscount(product)).toBe(false);
    expect(computeDiscountedPrice(product)).toEqual(money(19990));
    expect(computeDiscountAmount(product)).toEqual(money(0));
  });

  it('applies the percentage discount in cents', () => {
    expect(computeDiscountedPrice({ basePrice: money(19990), discountPercentage: 10 })).toEqual(
      money(17991),
    );
    expect(computeDiscountAmount({ basePrice: money(19990), discountPercentage: 10 })).toEqual(
      money(1999),
    );
  });

  it('rounds to the nearest cent', () => {
    // 19999 * 0.85 = 16999.15
    expect(computeDiscountedPrice({ basePrice: money(19999), discountPercentage: 15 })).toEqual(
      money(16999),
    );
  });

  it('handles a full discount', () => {
    expect(computeDiscountedPrice({ basePrice: money(19990), discountPercentage: 100 })).toEqual(
      money(0),
    );
  });

  it('clamps percentages outside 0..100', () => {
    expect(computeDiscountedPrice({ basePrice: money(1000), discountPercentage: -20 })).toEqual(
      money(1000),
    );
    expect(computeDiscountedPrice({ basePrice: money(1000), discountPercentage: 150 })).toEqual(
      money(0),
    );
  });

  it('keeps the original currency', () => {
    expect(computeDiscountedPrice({ basePrice: money(1000), discountPercentage: 50 })).toEqual({
      amount: 500,
      currency: 'BRL',
    });
  });
});
