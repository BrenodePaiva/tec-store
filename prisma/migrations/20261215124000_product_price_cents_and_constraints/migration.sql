-- Store product prices as integer centavos (BRL minor units).
ALTER TABLE "Product"
  ALTER COLUMN "basePrice" TYPE INTEGER USING ROUND("basePrice" * 100)::INTEGER;

ALTER TABLE "Product"
  ADD CONSTRAINT "Product_basePrice_non_negative" CHECK ("basePrice" >= 0),
  ADD CONSTRAINT "Product_discount_percentage_range" CHECK ("discountPercentage" BETWEEN 0 AND 100),
  ADD CONSTRAINT "Product_stock_non_negative" CHECK ("stock" >= 0);

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_amount_non_negative" CHECK ("amount" >= 0);

ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_quantity_positive" CHECK ("quantity" > 0),
  ADD CONSTRAINT "order_items_unit_price_non_negative" CHECK ("unitPrice" >= 0),
  ADD CONSTRAINT "order_items_subtotal_non_negative" CHECK ("subtotal" >= 0);

ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_rating_range" CHECK ("rating" BETWEEN 1 AND 5),
  ADD CONSTRAINT "reviews_helpful_count_non_negative" CHECK ("helpful_count" >= 0);

ALTER TABLE "ProductImage"
  ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX "ProductImage_one_primary_per_product"
  ON "ProductImage" ("productId")
  WHERE "isPrimary" = true;

CREATE INDEX "Product_stripe_price_id_idx" ON "Product" ("stripe_price_id");
