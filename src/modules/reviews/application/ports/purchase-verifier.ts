export type PaidOrder = {
  orderId: string;
};

export interface PurchaseVerifier {
  /**
   * Finds a paid order from the user containing the given product.
   * Orders store their items as JSON metadata, so this port keeps that
   * implementation detail out of the application layer.
   */
  findPaidOrderForProduct(userId: string, productId: string): Promise<PaidOrder | null>;
}
