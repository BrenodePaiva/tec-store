import { describe, expect, it } from 'vitest';

import { money } from '@/shared/domain/money';

import {
  addItemToCart,
  clearCartState,
  emptyCart,
  getCartTotals,
  removeItemFromCart,
  updateCartItemQuantity,
  type AddToCartInput,
} from './cart';

const product: AddToCartInput = {
  id: 'product-1',
  slug: 'teclado',
  name: 'Teclado',
  imageUrl: 'https://cdn.test/teclado.webp',
  unitPrice: money(9000),
  basePrice: money(10000),
  stock: 5,
};

describe('cart domain', () => {
  it('adds a new item with its base price', () => {
    const state = addItemToCart(emptyCart, product, 2);

    expect(state.items).toEqual([
      {
        productId: 'product-1',
        slug: 'teclado',
        name: 'Teclado',
        imageUrl: 'https://cdn.test/teclado.webp',
        unitPrice: money(9000),
        basePrice: money(10000),
        quantity: 2,
      },
    ]);
  });

  it('clamps the quantity to the available stock', () => {
    const state = addItemToCart(addItemToCart(emptyCart, product, 2), product, 5);

    expect(state.items[0]?.quantity).toBe(5);
  });

  it('returns the same state when stock prevents an increase', () => {
    const full = addItemToCart(emptyCart, product, 5);

    expect(addItemToCart(full, product, 1)).toBe(full);
  });

  it('computes totals in cents', () => {
    const state = addItemToCart(emptyCart, product, 2);
    const totals = getCartTotals(state.items);

    expect(totals).toEqual({
      itemCount: 2,
      subtotal: money(20000),
      discount: money(2000),
      delivery: money(0),
      total: money(18000),
    });
  });

  it('removes items and treats zero quantity as removal', () => {
    const state = addItemToCart(emptyCart, product, 2);

    expect(removeItemFromCart(state, 'missing')).toBe(state);
    expect(removeItemFromCart(state, 'product-1').items).toEqual([]);
    expect(updateCartItemQuantity(state, 'product-1', 0).items).toEqual([]);
  });

  it('updates the quantity without mutating the previous state', () => {
    const state = addItemToCart(emptyCart, product, 1);
    const next = updateCartItemQuantity(state, 'product-1', 3);

    expect(next.items[0]?.quantity).toBe(3);
    expect(state.items[0]?.quantity).toBe(1);
    expect(updateCartItemQuantity(next, 'product-1', 3)).toBe(next);
  });

  it('clears the cart', () => {
    expect(clearCartState()).toEqual(emptyCart);
  });
});
