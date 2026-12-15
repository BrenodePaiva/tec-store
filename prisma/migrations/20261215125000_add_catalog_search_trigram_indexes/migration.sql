-- Accelerate the case-insensitive contains search used by catalog search.
-- pg_trgm GIN indexes support ILIKE '%term%' predicates on Product.name and
-- Product.description. Partial indexes match the storefront isActive filter.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX "Product_name_active_trgm_idx"
  ON "Product" USING GIN ("name" gin_trgm_ops)
  WHERE "isActive" = true;

CREATE INDEX "Product_description_active_trgm_idx"
  ON "Product" USING GIN ("description" gin_trgm_ops)
  WHERE "isActive" = true;
