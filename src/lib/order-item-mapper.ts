import type { OrderItem as OrderItemView } from '@/lib/order-status';

export type OrderItemSource = {
  productId: string | null;
  productName: string;
  productSlug: string | null;
  productImageUrl: string | null;
  quantity: number;
  unitPrice: number;
  discountPercentage: number;
  subtotal: number;
  product: {
    images: Array<{ imageUrl: string; isPrimary: boolean }>;
  } | null;
};

export type OrderItemReviewState = {
  reviewed: boolean;
  reviewRating: number | null;
};

const EMPTY_REVIEW: OrderItemReviewState = { reviewed: false, reviewRating: null };

/**
 * Maps a persisted `OrderItem` (cents) to the view model consumed by the order
 * screens (reais). The image snapshot wins over the live product image so the
 * item stays stable after a product is edited or deleted.
 */
export function mapOrderItemToView(
  item: OrderItemSource,
  review: OrderItemReviewState = EMPTY_REVIEW,
): OrderItemView {
  const primaryImage =
    item.product?.images.find((image) => image.isPrimary) ?? item.product?.images[0];

  return {
    productId: item.productId,
    productSlug: item.productSlug,
    quantity: item.quantity,
    name: item.productName,
    imageUrl: item.productImageUrl ?? primaryImage?.imageUrl ?? null,
    unitPrice: item.unitPrice / 100,
    discountPercentage: item.discountPercentage,
    subtotal: item.subtotal / 100,
    reviewed: review.reviewed,
    reviewRating: review.reviewRating,
  };
}

/** Sums persisted order item subtotals (cents), used to validate the order total. */
export function sumOrderItemSubtotals(items: ReadonlyArray<{ subtotal: number }>): number {
  return items.reduce((total, item) => total + item.subtotal, 0);
}

/** True when every item has `subtotal = unitPrice * quantity` and they add up to the order amount. */
export function hasConsistentOrderItems(
  items: ReadonlyArray<{ unitPrice: number; quantity: number; subtotal: number }>,
  orderAmount: number,
): boolean {
  return (
    items.every((item) => item.unitPrice * item.quantity === item.subtotal) &&
    sumOrderItemSubtotals(items) === orderAmount
  );
}
