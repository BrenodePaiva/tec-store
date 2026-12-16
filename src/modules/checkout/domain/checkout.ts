import { computeDiscountedPrice, type Priceable, type Product } from '@/modules/catalog/domain';
import { DomainError } from '@/shared/domain/errors';
import { money, sumMoney, type Money } from '@/shared/domain/money';

export const MAX_CHECKOUT_ITEMS = 50;
export const MAX_CHECKOUT_ITEM_QUANTITY = 99;

export type CheckoutItemInput = {
  productId: string;
  quantity: number;
};

export type CheckoutProduct = Priceable &
  Pick<Product, 'id' | 'name' | 'slug' | 'stock' | 'isActive' | 'stripePriceId' | 'images'>;

export type CheckoutLine = {
  productId: string;
  productName: string;
  productSlug: string;
  productImageUrl: string | null;
  quantity: number;
  unitPrice: Money;
  discountPercentage: number;
  subtotal: Money;
  stripePriceId: string | null;
};

export type CheckoutSummary = {
  lines: CheckoutLine[];
  total: Money;
};

/**
 * Validates client-supplied checkout items. Duplicated products are rejected
 * instead of merged so the buyer sees exactly what was priced and charged.
 */
export function validateCheckoutItems(
  items: ReadonlyArray<CheckoutItemInput>,
): CheckoutItemInput[] {
  if (!Array.isArray(items) || items.length === 0) {
    throw new DomainError('CHECKOUT_EMPTY', 'Seu carrinho está vazio.');
  }

  if (items.length > MAX_CHECKOUT_ITEMS) {
    throw new DomainError(
      'CHECKOUT_INVALID_ITEMS',
      `O carrinho permite no máximo ${MAX_CHECKOUT_ITEMS} itens diferentes.`,
    );
  }

  const seenProductIds = new Set<string>();
  const normalized: CheckoutItemInput[] = [];

  for (const item of items) {
    const productId = typeof item?.productId === 'string' ? item.productId.trim() : '';

    if (!productId) {
      throw new DomainError(
        'CHECKOUT_INVALID_ITEMS',
        'Um item do carrinho é inválido. Atualize a página e tente novamente.',
      );
    }

    if (
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > MAX_CHECKOUT_ITEM_QUANTITY
    ) {
      throw new DomainError(
        'CHECKOUT_INVALID_ITEMS',
        'Alguma quantidade do carrinho é inválida. Atualize a página e tente novamente.',
      );
    }

    if (seenProductIds.has(productId)) {
      throw new DomainError(
        'CHECKOUT_INVALID_ITEMS',
        'Há produtos duplicados no carrinho. Atualize a página e tente novamente.',
      );
    }

    seenProductIds.add(productId);
    normalized.push({ productId, quantity: item.quantity });
  }

  return normalized;
}

export function calculateLineSubtotal(unitPrice: Money, quantity: number): Money {
  return money(unitPrice.amount * quantity, unitPrice.currency);
}

/**
 * Prices the cart from authoritative catalog data (never from client prices),
 * validates availability/stock and returns snapshotted lines plus the total.
 */
export function buildCheckoutSummary(
  items: ReadonlyArray<CheckoutItemInput>,
  products: ReadonlyArray<CheckoutProduct>,
): CheckoutSummary {
  const normalizedItems = validateCheckoutItems(items);
  const productMap = new Map(products.map((product) => [product.id, product]));

  const lines = normalizedItems.map((item): CheckoutLine => {
    const product = productMap.get(item.productId);

    if (!product || !product.isActive) {
      throw new DomainError(
        'PRODUCT_UNAVAILABLE',
        product
          ? `O produto "${product.name}" não está mais disponível. Remova-o do carrinho e tente novamente.`
          : 'Um produto do carrinho não está mais disponível. Atualize o carrinho e tente novamente.',
      );
    }

    if (product.stock < item.quantity) {
      throw new DomainError(
        'INSUFFICIENT_STOCK',
        product.stock === 0
          ? `O produto "${product.name}" está sem estoque.`
          : `Estoque insuficiente para "${product.name}". Disponível: ${product.stock} unidade(s).`,
      );
    }

    const unitPrice = computeDiscountedPrice(product);
    const primaryImage = product.images.find((image) => image.isPrimary) ?? product.images[0];

    return {
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      productImageUrl: primaryImage?.imageUrl ?? null,
      quantity: item.quantity,
      unitPrice,
      discountPercentage: product.discountPercentage,
      subtotal: calculateLineSubtotal(unitPrice, item.quantity),
      stripePriceId: product.stripePriceId,
    };
  });

  return {
    lines,
    total: sumMoney(lines.map((line) => line.subtotal)),
  };
}
