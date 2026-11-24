'use client';

import { useSyncExternalStore } from 'react';

import type { ProductWithImages } from '@/lib/product';
import { computeDiscountedPrice } from '@/lib/product';

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  unitPrice: number;
  basePrice: number;
  quantity: number;
};

export type AddToCartInput = {
  id: string;
  slug: string;
  name: string;
  imageUrl?: string | null;
  unitPrice: number;
  basePrice?: number;
  stock?: number;
};

type CartState = { items: CartItem[] };

const STORAGE_KEY = 'tec-store:cart';

const emptyState: CartState = { items: [] };

let state: CartState = emptyState;
const listeners = new Set<() => void>();

function loadFromStorage(): CartState {
  if (typeof window === 'undefined') return emptyState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState;
    const parsed = JSON.parse(raw) as CartState;
    if (!parsed || !Array.isArray(parsed.items)) return emptyState;
    return {
      items: parsed.items.map((item) => ({
        ...item,
        basePrice: typeof item.basePrice === 'number' ? item.basePrice : item.unitPrice,
      })),
    };
  } catch {
    return emptyState;
  }
}

function persist() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors (e.g. quota / private mode)
  }
}

function setState(next: CartState) {
  state = next;
  persist();
  listeners.forEach((listener) => listener());
}

if (typeof window !== 'undefined') {
  state = loadFromStorage();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      state = loadFromStorage();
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

function getSnapshot() {
  return state;
}

function getServerSnapshot() {
  return emptyState;
}

export function addItem(input: AddToCartInput, quantity = 1) {
  const existing = state.items.find((item) => item.productId === input.id);
  if (existing) {
    const max = input.stock ?? existing.quantity + quantity;
    const nextQty = Math.min(existing.quantity + quantity, max);
    if (nextQty <= existing.quantity) return;
    setState({
      items: state.items.map((item) =>
        item.productId === input.id ? { ...item, quantity: nextQty } : item,
      ),
    });
    return;
  }
  const qty = input.stock ? Math.min(quantity, input.stock) : quantity;
  if (qty <= 0) return;
  setState({
    items: [
      ...state.items,
      {
        productId: input.id,
        slug: input.slug,
        name: input.name,
        imageUrl: input.imageUrl ?? null,
        unitPrice: input.unitPrice,
        basePrice: input.basePrice ?? input.unitPrice,
        quantity: qty,
      },
    ],
  });
}

export function removeItem(productId: string) {
  setState({ items: state.items.filter((item) => item.productId !== productId) });
}

export function updateQuantity(productId: string, quantity: number) {
  if (quantity <= 0) {
    removeItem(productId);
    return;
  }
  setState({
    items: state.items.map((item) => (item.productId === productId ? { ...item, quantity } : item)),
  });
}

export function clearCart() {
  setState({ items: [] });
}

export function useCart() {
  const cart = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const itemCount = cart.items.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.items.reduce(
    (acc, item) => acc + (item.basePrice ?? item.unitPrice) * item.quantity,
    0,
  );
  const discount = cart.items.reduce(
    (acc, item) => acc + ((item.basePrice ?? item.unitPrice) - item.unitPrice) * item.quantity,
    0,
  );
  const delivery = 0;
  const total = subtotal - discount + delivery;
  return {
    items: cart.items,
    itemCount,
    subtotal,
    discount,
    delivery,
    total,
    addItem,
    removeItem,
    updateQuantity,
    clear: clearCart,
  };
}

export function productToAddInput(product: ProductWithImages) {
  const primaryImage = product.images.find((image) => image.isPrimary) ?? product.images[0];
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    imageUrl: primaryImage?.imageUrl ?? null,
    unitPrice: computeDiscountedPrice(product),
    basePrice: Number(product.basePrice),
    stock: product.stock,
  };
}
