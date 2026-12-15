import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import {
  getCategories as getCategoriesQuery,
  getCategoryBySlug as getCategoryBySlugQuery,
  getCategoryWithProducts as getCategoryWithProductsQuery,
  getDiscountedProducts as getDiscountedProductsQuery,
  getProductWithImages as getProductWithImagesQuery,
  getProducts as getProductsQuery,
  getRecommendedProducts as getRecommendedProductsQuery,
  normalizeProductSearchQuery,
  searchProducts as searchProductsQuery,
} from '@/modules/catalog';

export async function getCategories() {
  'use cache';
  cacheLife('hours');
  cacheTag('categories');

  return getCategoriesQuery();
}

export async function getCategoryBySlug(slug: string) {
  'use cache';
  cacheLife('hours');
  cacheTag('categories');

  return getCategoryBySlugQuery(slug);
}

export async function getCategoryWithProducts(slug: string, options?: { limit?: number }) {
  'use cache';
  cacheLife('hours');
  cacheTag('categories');
  cacheTag('products');

  return getCategoryWithProductsQuery(slug, options);
}

export async function getProducts(options?: { limit?: number }) {
  'use cache';
  cacheLife('hours');
  cacheTag('products');

  return getProductsQuery(options);
}

export async function searchProducts(rawQuery: string) {
  const query = normalizeProductSearchQuery(rawQuery);

  if (!query) {
    return [];
  }

  return searchProductsCached(query);
}

async function searchProductsCached(query: string) {
  'use cache';
  // Search keys are normalized (trim/lower/whitespace/max length) by the
  // public wrapper and expire quickly to bound unbounded query cardinality.
  cacheLife('minutes');
  cacheTag('products');

  return searchProductsQuery(query);
}

export async function getProductWithImages(slug: string) {
  'use cache';
  cacheLife('hours');
  cacheTag('products');

  return getProductWithImagesQuery(slug);
}

export async function getDiscountedProducts(options?: { limit?: number }) {
  'use cache';
  cacheLife('hours');
  cacheTag('products');

  return getDiscountedProductsQuery(options);
}

export async function getRecommendedProducts(input: {
  categoryId: string;
  excludeSlug: string;
  limit?: number;
}) {
  'use cache';
  cacheLife('hours');
  cacheTag('products');

  return getRecommendedProductsQuery(input);
}
