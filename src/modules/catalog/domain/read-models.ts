import type { Category, CategorySummary } from './category';
import type { Product } from './product';

export type ProductWithCategory = Product & {
  category: CategorySummary;
};

export type CategoryWithProducts = Category & {
  products: Product[];
};

/** Admin listing rows carry the category summary alongside the product. */
export type AdminProduct = ProductWithCategory;
