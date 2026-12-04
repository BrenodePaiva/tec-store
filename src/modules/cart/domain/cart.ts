import {
  addMoney,
  multiplyMoney,
  subtractMoney,
  sumMoney,
  zeroMoney,
  type Money,
} from '@/shared/domain/money';

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  unitPrice: Money;
  basePrice: Money;
  quantity: number;
};

export type AddToCartInput = {
  id: string;
  slug: string;
  name: string;
  imageUrl?: string | null;
  unitPrice: Money;
  basePrice?: Money;
  stock?: number;
};

export type CartState = { items: CartItem[] };

export type CartTotals = {
  itemCount: number;
  subtotal: Money;
  discount: Money;
  delivery: Money;
  total: Money;
};

export const emptyCart: CartState = { items: [] };

export function addItemToCart(state: CartState, input: AddToCartInput, quantity = 1): CartState {
  const existing = state.items.find((item) => item.productId === input.id);

  if (existing) {
    const max = input.stock ?? existing.quantity + quantity;
    const nextQuantity = Math.min(existing.quantity + quantity, max);

    if (nextQuantity <= existing.quantity) {
      return state;
    }

    return {
      items: state.items.map((item) =>
        item.productId === input.id ? { ...item, quantity: nextQuantity } : item,
      ),
    };
  }

  const nextQuantity = input.stock ? Math.min(quantity, input.stock) : quantity;

  if (nextQuantity <= 0) {
    return state;
  }

  return {
    items: [
      ...state.items,
      {
        productId: input.id,
        slug: input.slug,
        name: input.name,
        imageUrl: input.imageUrl ?? null,
        unitPrice: input.unitPrice,
        basePrice: input.basePrice ?? input.unitPrice,
        quantity: nextQuantity,
      },
    ],
  };
}

export function removeItemFromCart(state: CartState, productId: string): CartState {
  if (!state.items.some((item) => item.productId === productId)) {
    return state;
  }

  return { items: state.items.filter((item) => item.productId !== productId) };
}

export function updateCartItemQuantity(
  state: CartState,
  productId: string,
  quantity: number,
): CartState {
  if (quantity <= 0) {
    return removeItemFromCart(state, productId);
  }

  const existing = state.items.find((item) => item.productId === productId);

  if (!existing || existing.quantity === quantity) {
    return state;
  }

  return {
    items: state.items.map((item) => (item.productId === productId ? { ...item, quantity } : item)),
  };
}

export const clearCartState = (): CartState => emptyCart;

export function getCartTotals(items: readonly CartItem[]): CartTotals {
  const subtotal = sumMoney(items.map((item) => multiplyMoney(item.basePrice, item.quantity)));
  const total = sumMoney(items.map((item) => multiplyMoney(item.unitPrice, item.quantity)));
  const delivery = zeroMoney();

  return {
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    subtotal,
    discount: subtractMoney(subtotal, total),
    delivery,
    total: addMoney(total, delivery),
  };
}
