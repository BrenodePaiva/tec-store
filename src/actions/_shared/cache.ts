import { revalidatePath, updateTag } from 'next/cache';

export function invalidateProductCaches(options: { includeCategoriesDashboard?: boolean } = {}) {
  updateTag('products');
  updateTag('categories');
  revalidatePath('/dashboard/products');
  revalidatePath('/');
  revalidatePath('/category/[slug]', 'page');
  revalidatePath('/product/[slug]', 'page');

  if (options.includeCategoriesDashboard) {
    revalidatePath('/dashboard/categories');
  }
}

export function invalidateCategoryCaches(options: { slugChanged?: boolean } = {}) {
  updateTag('categories');
  revalidatePath('/dashboard/categories');

  if (options.slugChanged) {
    revalidatePath('/category/[slug]', 'page');
  }
}

export function invalidateReviewCaches() {
  updateTag('reviews');
  updateTag('products');
  revalidatePath('/product/[slug]', 'page');
  revalidatePath('/orders');
  revalidatePath('/dashboard/reviews');
}
