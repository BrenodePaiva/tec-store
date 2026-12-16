import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  updateTag: vi.fn(),
}));

vi.mock('next/cache', () => ({
  revalidatePath: mocks.revalidatePath,
  updateTag: mocks.updateTag,
}));

import { invalidateCategoryCaches, invalidateProductCaches, invalidateReviewCaches } from './cache';

describe('centralized cache invalidation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('invalidates product storefront and admin caches', () => {
    invalidateProductCaches({ includeCategoriesDashboard: true });

    expect(mocks.updateTag).toHaveBeenCalledWith('products');
    expect(mocks.updateTag).toHaveBeenCalledWith('categories');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/dashboard/products');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/dashboard/categories');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/category/[slug]', 'page');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/product/[slug]', 'page');
  });

  it('invalidates category caches and slug route only when needed', () => {
    invalidateCategoryCaches();

    expect(mocks.updateTag).toHaveBeenCalledWith('categories');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/dashboard/categories');
    expect(mocks.revalidatePath).not.toHaveBeenCalledWith('/category/[slug]', 'page');

    invalidateCategoryCaches({ slugChanged: true });
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/category/[slug]', 'page');
  });

  it('invalidates review related product, order and dashboard caches', () => {
    invalidateReviewCaches();

    expect(mocks.updateTag).toHaveBeenCalledWith('reviews');
    expect(mocks.updateTag).toHaveBeenCalledWith('products');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/product/[slug]', 'page');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/orders');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/dashboard/reviews');
  });
});
