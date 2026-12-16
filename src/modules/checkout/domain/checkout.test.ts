import { describe, expect, it } from 'vitest';

import { money } from '@/shared/domain/money';

import {
  buildCheckoutSummary,
  calculateLineSubtotal,
  validateCheckoutItems,
  type CheckoutProduct,
} from './checkout';

function makeProduct(overrides: Partial<CheckoutProduct> = {}): CheckoutProduct {
  return {
    id: 'product-1',
    name: 'Teclado Mecânico',
    slug: 'teclado-mecanico',
    basePrice: money(19990),
    discountPercentage: 0,
    stock: 5,
    isActive: true,
    stripePriceId: 'price_1',
    images: [
      { id: 'image-1', imageUrl: 'https://cdn.test/secondary.webp', alt: null, isPrimary: false },
      { id: 'image-2', imageUrl: 'https://cdn.test/primary.webp', alt: null, isPrimary: true },
    ],
    ...overrides,
  };
}

describe('validateCheckoutItems', () => {
  it('normalizes valid items', () => {
    expect(
      validateCheckoutItems([
        { productId: ' product-1 ', quantity: 2 },
        { productId: 'product-2', quantity: 1 },
      ]),
    ).toEqual([
      { productId: 'product-1', quantity: 2 },
      { productId: 'product-2', quantity: 1 },
    ]);
  });

  it('rejects an empty cart', () => {
    expect(() => validateCheckoutItems([])).toThrowError(/carrinho está vazio/i);
  });

  it.each([0, -1, 1.5, 100, Number.NaN])('rejects invalid quantity %s', (quantity) => {
    expect(() => validateCheckoutItems([{ productId: 'product-1', quantity }])).toThrowError(
      /quantidade/i,
    );
  });

  it('rejects duplicated products', () => {
    expect(() =>
      validateCheckoutItems([
        { productId: 'product-1', quantity: 1 },
        { productId: 'product-1', quantity: 1 },
      ]),
    ).toThrowError(/duplicados/i);
  });

  it('rejects more than 50 distinct items', () => {
    const items = Array.from({ length: 51 }, (_, index) => ({
      productId: `product-${index}`,
      quantity: 1,
    }));

    expect(() => validateCheckoutItems(items)).toThrowError(/no máximo 50/i);
  });
});

describe('buildCheckoutSummary', () => {
  it('prices lines in cents with 0%, 50% and 100% discounts', () => {
    const products = [
      makeProduct({ id: 'p0', basePrice: money(19990), discountPercentage: 0 }),
      makeProduct({ id: 'p50', basePrice: money(19999), discountPercentage: 50 }),
      makeProduct({ id: 'p100', basePrice: money(5000), discountPercentage: 100 }),
    ];

    const summary = buildCheckoutSummary(
      [
        { productId: 'p0', quantity: 2 },
        { productId: 'p50', quantity: 1 },
        { productId: 'p100', quantity: 3 },
      ],
      products,
    );

    expect(summary.lines.map((line) => line.unitPrice)).toEqual([
      money(19990),
      money(10000),
      money(0),
    ]);
    expect(summary.lines.map((line) => line.subtotal)).toEqual([
      money(39980),
      money(10000),
      money(0),
    ]);
    expect(summary.total).toEqual(money(49980));
  });

  it('rounds the discounted unit price once at the cent', () => {
    const summary = buildCheckoutSummary(
      [{ productId: 'product-1', quantity: 2 }],
      [makeProduct({ basePrice: money(19999), discountPercentage: 15 })],
    );

    expect(summary.lines[0]?.unitPrice).toEqual(money(16999));
    expect(summary.lines[0]?.subtotal).toEqual(money(33998));
  });

  it('snapshots the primary image and product data', () => {
    const summary = buildCheckoutSummary(
      [{ productId: 'product-1', quantity: 1 }],
      [makeProduct()],
    );

    expect(summary.lines[0]).toMatchObject({
      productId: 'product-1',
      productName: 'Teclado Mecânico',
      productSlug: 'teclado-mecanico',
      productImageUrl: 'https://cdn.test/primary.webp',
      unitPrice: { amount: 19990, currency: 'BRL' },
      subtotal: { amount: 19990, currency: 'BRL' },
      discountPercentage: 0,
      stripePriceId: 'price_1',
    });
  });

  it('rejects missing or inactive products', () => {
    expect(() => buildCheckoutSummary([{ productId: 'missing', quantity: 1 }], [])).toThrowError(
      /não está mais disponível/i,
    );

    expect(() =>
      buildCheckoutSummary(
        [{ productId: 'product-1', quantity: 1 }],
        [makeProduct({ isActive: false })],
      ),
    ).toThrowError(/não está mais disponível/i);
  });

  it('rejects quantities above available stock', () => {
    expect(() =>
      buildCheckoutSummary([{ productId: 'product-1', quantity: 3 }], [makeProduct({ stock: 2 })]),
    ).toThrowError(/Estoque insuficiente/i);

    expect(() =>
      buildCheckoutSummary([{ productId: 'product-1', quantity: 1 }], [makeProduct({ stock: 0 })]),
    ).toThrowError(/sem estoque/i);
  });
});

describe('calculateLineSubtotal', () => {
  it('multiplies integer cents without floating point drift', () => {
    expect(calculateLineSubtotal(money(16999), 3)).toEqual(money(50997));
  });
});
