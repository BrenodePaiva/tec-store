import {
  parsePositivePage,
  parseRating,
  parseReviewSort,
  type AdminReviewFilters,
  type ReviewFilters,
  type ReviewStatus,
} from '../domain';

export const REVIEWS_PAGE_SIZE = 5;
export const ADMIN_REVIEWS_PAGE_SIZE = 15;

type RawSearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseReviewFilters(searchParams: RawSearchParams): ReviewFilters {
  const page = parsePositivePage(firstValue(searchParams['page']));
  const rating = parseRating(firstValue(searchParams['rating']));
  const sort = parseReviewSort(firstValue(searchParams['sort']));

  return {
    page,
    pageSize: REVIEWS_PAGE_SIZE,
    sort,
    ...(rating ? { rating } : {}),
  };
}

export function parseAdminReviewStatus(value: string | undefined): ReviewStatus | undefined {
  if (value === 'PUBLISHED' || value === 'HIDDEN') {
    return value;
  }

  return undefined;
}

export function parseAdminReviewFilters(searchParams: RawSearchParams): AdminReviewFilters {
  const page = parsePositivePage(firstValue(searchParams['page']));
  const status = parseAdminReviewStatus(firstValue(searchParams['status']));
  const rating = parseRating(firstValue(searchParams['rating']));
  const query = firstValue(searchParams['q'])?.trim();

  return {
    page,
    pageSize: ADMIN_REVIEWS_PAGE_SIZE,
    ...(status ? { status } : {}),
    ...(rating ? { rating } : {}),
    ...(query ? { query } : {}),
  };
}
