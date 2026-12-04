import { money, type Money } from '@/shared/domain/money';

import { emptyCart, type CartItem, type CartState } from '../domain/cart';

export const CART_STORAGE_KEY = 'tec-store:cart';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Old carts stored prices as numbers in reais; new ones store `Money` in cents.
 * This converts the legacy shape on load so existing users do not lose the cart.
 */
const normalizeMoney = (value: unknown, fallback: Money | null): Money | null => {
  if (isRecord(value) && typeof value.amount === 'number' && Number.isFinite(value.amount)) {
    return money(value.amount);
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return money(Math.round(value * 100));
  }

  return fallback;
};

const toCartItem = (value: unknown): CartItem | null => {
  if (!isRecord(value)) {
    return null;
  }

  const { productId, slug, name, imageUrl, quantity } = value;
  const unitPrice = normalizeMoney(value.unitPrice, null);

  if (
    typeof productId !== 'string' ||
    typeof slug !== 'string' ||
    typeof name !== 'string' ||
    typeof quantity !== 'number' ||
    quantity <= 0 ||
    !unitPrice
  ) {
    return null;
  }

  return {
    productId,
    slug,
    name,
    imageUrl: typeof imageUrl === 'string' ? imageUrl : null,
    unitPrice,
    basePrice: normalizeMoney(value.basePrice, unitPrice) ?? unitPrice,
    quantity: Math.trunc(quantity),
  };
};

export function parseStoredCart(raw: string | null): CartState {
  if (!raw) {
    return emptyCart;
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!isRecord(parsed) || !Array.isArray(parsed.items)) {
      return emptyCart;
    }

    const items = parsed.items.map(toCartItem).filter((item): item is CartItem => item !== null);

    return { items };
  } catch {
    return emptyCart;
  }
}

export function loadCart(): CartState {
  if (typeof window === 'undefined') {
    return emptyCart;
  }

  try {
    return parseStoredCart(window.localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return emptyCart;
  }
}

export function saveCart(state: CartState): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors (e.g. quota / private mode)
  }
}
