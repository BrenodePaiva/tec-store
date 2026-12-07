import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import {
  getProductReviewSummary as getProductReviewSummaryQuery,
  getProductReviews as getProductReviewsQuery,
  type ReviewFilters,
} from '@/modules/reviews';

export async function getProductReviews(productId: string, filters: ReviewFilters) {
  'use cache';
  cacheLife('minutes');
  cacheTag('reviews');
  cacheTag(`reviews:${productId}`);

  return getProductReviewsQuery(productId, filters);
}

export async function getProductReviewSummary(productId: string) {
  'use cache';
  cacheLife('minutes');
  cacheTag('reviews');
  cacheTag(`reviews:${productId}`);

  return getProductReviewSummaryQuery(productId);
}
