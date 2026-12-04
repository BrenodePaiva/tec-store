import { describe, expect, it } from 'vitest';

import { money } from '@/shared/domain/money';

import { parseStoredCart } from './local-storage';

describe('parseStoredCart', () => {
  it('returns an empty cart for missing or invalid payloads', () => {
    expect(parseStoredCart(null)).toEqual({ items: [] });
    expect(parseStoredCart('not-json')).toEqual({ items: [] });
    expect(parseStoredCart('{"items":{}}')).toEqual({ items: [] });
  });

  it('migrates prices stored in reais to cents', () => {
    const state = parseStoredCart(
      JSON.stringify({
        items: [
          {
            productId: 'product-1',
            slug: 'teclado',
            name: 'Teclado',
            imageUrl: null,
            unitPrice: 199.9,
            basePrice: 249.9,
            quantity: 2,
          },
        ],
      }),
    );

    expect(state.items[0]).toMatchObject({
      unitPrice: money(19990),
      basePrice: money(24990),
      quantity: 2,
    });
  });

  it('keeps the current Money shape', () => {
    const state = parseStoredCart(
      JSON.stringify({
        items: [
          {
            productId: 'product-1',
            slug: 'teclado',
            name: 'Teclado',
            unitPrice: money(19990),
            basePrice: money(24990),
            quantity: 1,
          },
        ],
      }),
    );

    expect(state.items[0]?.unitPrice).toEqual(money(19990));
  });

  it('falls back to the unit price when basePrice is missing', () => {
    const state = parseStoredCart(
      JSON.stringify({
        items: [
          {
            productId: 'product-1',
            slug: 'teclado',
            name: 'Teclado',
            unitPrice: 100,
            quantity: 1,
          },
        ],
      }),
    );

    expect(state.items[0]?.basePrice).toEqual(money(10000));
  });

  it('drops invalid items but keeps valid ones', () => {
    const state = parseStoredCart(
      JSON.stringify({
        items: [
          { productId: 'missing-fields' },
          {
            productId: 'product-1',
            slug: 'teclado',
            name: 'Teclado',
            unitPrice: 100,
            quantity: 1,
          },
        ],
      }),
    );

    expect(state.items).toHaveLength(1);
    expect(state.items[0]?.productId).toBe('product-1');
  });
});
