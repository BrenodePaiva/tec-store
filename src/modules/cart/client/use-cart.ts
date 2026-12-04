'use client';

import { useSyncExternalStore } from 'react';

import {
  addItemToCart,
  clearCartState,
  emptyCart,
  getCartTotals,
  removeItemFromCart,
  updateCartItemQuantity,
  type AddToCartInput,
  type CartState,
} from '../domain/cart';
import { CART_STORAGE_KEY, loadCart, saveCart } from '../infrastructure/local-storage';

let state: CartState = typeof window !== 'undefined' ? loadCart() : emptyCart;

const listeners = new Set<() => void>();

function commit(next: CartState) {
  if (next === state) {
    return;
  }

  state = next;
  saveCart(state);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key === CART_STORAGE_KEY) {
      state = loadCart();
      listeners.forEach((registered) => registered());
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }

  return () => {
    listeners.delete(listener);

    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

const getSnapshot = () => state;
const getServerSnapshot = () => emptyCart;

export function addItem(input: AddToCartInput, quantity = 1) {
  commit(addItemToCart(state, input, quantity));
}

export function removeItem(productId: string) {
  commit(removeItemFromCart(state, productId));
}

export function updateQuantity(productId: string, quantity: number) {
  commit(updateCartItemQuantity(state, productId, quantity));
}

export function clearCart() {
  commit(clearCartState());
}

export function useCart() {
  const cart = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const totals = getCartTotals(cart.items);

  return {
    items: cart.items,
    ...totals,
    addItem,
    removeItem,
    updateQuantity,
    clear: clearCart,
  };
}
