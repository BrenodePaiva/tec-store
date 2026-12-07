export const REVIEW_COMMENT_MIN_LENGTH = 10;
export const REVIEW_COMMENT_MAX_LENGTH = 1000;
export const REVIEW_TITLE_MAX_LENGTH = 80;
export const REVIEWS_PAGE_SIZE = 5;

export type ReviewStatus = 'PUBLISHED' | 'HIDDEN';

export type ReviewSort = 'recent' | 'helpful' | 'highest' | 'lowest';

export type Rating = 1 | 2 | 3 | 4 | 5;

export type ReviewAuthor = {
  name: string;
  image: string | null;
};

export type StoreReply = {
  content: string;
  createdAt: Date;
  updatedAt: Date;
};

export type ProductReview = {
  id: string;
  productId: string;
  userId: string;
  rating: Rating;
  title: string | null;
  comment: string;
  status: ReviewStatus;
  helpfulCount: number;
  createdAt: Date;
  updatedAt: Date;
  author: ReviewAuthor;
  reply: StoreReply | null;
};

export type ReviewPage = {
  items: ProductReview[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type ReviewSummary = {
  average: number;
  total: number;
  distribution: Record<Rating, number>;
};

export type ReviewViewerState = {
  hasPurchased: boolean;
  review: ProductReview | null;
};

export type ReviewFilters = {
  page: number;
  pageSize: number;
  sort: ReviewSort;
  rating?: Rating;
};

export type AdminReview = ProductReview & {
  product: {
    id: string;
    name: string;
    slug: string;
  };
  email: string;
};

export type AdminReviewPage = {
  items: AdminReview[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type AdminReviewFilters = {
  page: number;
  pageSize: number;
  status?: ReviewStatus;
  rating?: Rating;
  query?: string;
};

export type SaveReviewInput = {
  productId: string;
  userId: string;
  rating: number;
  title?: string;
  comment: string;
};

export type ReviewWriteData = {
  productId: string;
  userId: string;
  orderId: string | null;
  rating: Rating;
  title: string | null;
  comment: string;
};

export type ReviewUpdateData = {
  rating: Rating;
  title: string | null;
  comment: string;
};

const RATINGS: Rating[] = [1, 2, 3, 4, 5];

export function isValidRating(value: number): value is Rating {
  return RATINGS.includes(value as Rating);
}

export function parseRating(value: string | number | null | undefined): Rating | undefined {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }

  const numberValue = typeof value === 'number' ? value : Number(value);

  return isValidRating(numberValue) ? numberValue : undefined;
}

export function parseReviewSort(value: string | null | undefined): ReviewSort {
  if (value === 'helpful' || value === 'highest' || value === 'lowest') {
    return value;
  }

  return 'recent';
}

export function parsePositivePage(value: string | null | undefined, fallback = 1): number {
  const numberValue = Number(value);

  if (!Number.isInteger(numberValue) || numberValue < 1) {
    return fallback;
  }

  return numberValue;
}

export function buildDistribution(ratings: readonly number[]): Record<Rating, number> {
  const distribution: Record<Rating, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  for (const rating of ratings) {
    if (isValidRating(rating)) {
      distribution[rating] += 1;
    }
  }

  return distribution;
}

export function calculateReviewSummaryFromDistribution(
  distribution: Record<Rating, number>,
): ReviewSummary {
  const total = RATINGS.reduce((sum, rating) => sum + distribution[rating], 0);
  const ratingSum = RATINGS.reduce((sum, rating) => sum + rating * distribution[rating], 0);

  return {
    average: total === 0 ? 0 : Math.round((ratingSum / total) * 100) / 100,
    total,
    distribution,
  };
}

export function calculateReviewSummary(ratings: readonly number[]): ReviewSummary {
  return calculateReviewSummaryFromDistribution(buildDistribution(ratings));
}

export function formatRatingAverage(average: number): string {
  return average.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export function ratingLabel(rating: Rating): string {
  return rating === 1 ? '1 estrela' : `${rating} estrelas`;
}

export function normalizeReviewInput(input: SaveReviewInput): ReviewWriteData | null {
  const comment = input.comment.trim();
  const title = input.title?.trim();

  if (!isValidRating(input.rating)) {
    return null;
  }

  if (comment.length < REVIEW_COMMENT_MIN_LENGTH || comment.length > REVIEW_COMMENT_MAX_LENGTH) {
    return null;
  }

  if (title && title.length > REVIEW_TITLE_MAX_LENGTH) {
    return null;
  }

  return {
    productId: input.productId,
    userId: input.userId,
    orderId: null,
    rating: input.rating,
    title: title && title.length > 0 ? title : null,
    comment,
  };
}
