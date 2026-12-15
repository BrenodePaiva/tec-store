import { describe, expect, it } from 'vitest';

import {
  hasConsistentOrderItems,
  mapOrderItemToView,
  sumOrderItemSubtotals,
  type OrderItemSource,
} from './order-item';

const makeSource = (overrides: Partial<OrderItemSource> = {}): OrderItemSource => ({
  productId: 'product-1',
  productName: 'Teclado Mecânico',
  productSlug: 'teclado-mecanico',
  productImageUrl: null,
  quantity: 2,
  unitPrice: 19990,
  discountPercentage: 10,
  subtotal: 39980,
  product: null,
  ...overrides,
});

describe('mapOrderItemToView', () => {
  it('keeps money values in integer cents', () => {
    const view = mapOrderItemToView(makeSource());

    expect(view.name).toBe('Teclado Mecânico');
    expect(view.productSlug).toBe('teclado-mecanico');
    expect(view.unitPrice).toEqual({ amount: 19990, currency: 'BRL' });
    expect(view.subtotal).toEqual({ amount: 39980, currency: 'BRL' });
    expect(view.imageUrl).toBeNull();
  });

  it('prefers the image snapshot over the live product image', () => {
    const view = mapOrderItemToView(
      makeSource({
        productImageUrl: 'https://cdn.test/snapshot.webp',
        product: {
          images: [
            { imageUrl: 'https://cdn.test/live-secondary.webp', isPrimary: false },
            { imageUrl: 'https://cdn.test/live-primary.webp', isPrimary: true },
          ],
        },
      }),
    );

    expect(view.imageUrl).toBe('https://cdn.test/snapshot.webp');
  });

  it('falls back to the live primary image when no snapshot exists', () => {
    const view = mapOrderItemToView(
      makeSource({
        product: {
          images: [{ imageUrl: 'https://cdn.test/live-primary.webp', isPrimary: true }],
        },
      }),
    );

    expect(view.imageUrl).toBe('https://cdn.test/live-primary.webp');
  });

  it('keeps items readable when the product was deleted', () => {
    const view = mapOrderItemToView(makeSource({ productId: null, product: null }), {
      reviewed: true,
      reviewRating: 5,
    });

    expect(view.productId).toBeNull();
    expect(view.reviewed).toBe(true);
    expect(view.reviewRating).toBe(5);
  });
});

describe('order item totals', () => {
  it('sums subtotals in cents', () => {
    expect(sumOrderItemSubtotals([{ subtotal: 1000 }, { subtotal: 2500 }])).toBe(3500);
  });

  it('accepts a consistent order', () => {
    expect(
      hasConsistentOrderItems(
        [
          { unitPrice: 1000, quantity: 2, subtotal: 2000 },
          { unitPrice: 500, quantity: 1, subtotal: 500 },
        ],
        2500,
      ),
    ).toBe(true);
  });

  it('rejects an order whose items do not match the total', () => {
    expect(hasConsistentOrderItems([{ unitPrice: 1000, quantity: 2, subtotal: 2000 }], 2500)).toBe(
      false,
    );
  });

  it('rejects an item with an inconsistent subtotal', () => {
    expect(hasConsistentOrderItems([{ unitPrice: 1000, quantity: 2, subtotal: 1000 }], 1000)).toBe(
      false,
    );
  });
});
