import { describe, expect, it } from 'vitest';

import {
  buildDistribution,
  calculateReviewSummary,
  calculateReviewSummaryFromDistribution,
  formatRatingAverage,
  isValidRating,
  normalizeReviewInput,
  parseRating,
  parseReviewSort,
  ratingLabel,
} from './review';

describe('review domain', () => {
  it('validates ratings between 1 and 5', () => {
    expect(isValidRating(1)).toBe(true);
    expect(isValidRating(5)).toBe(true);
    expect(isValidRating(0)).toBe(false);
    expect(isValidRating(6)).toBe(false);
    expect(isValidRating(4.5)).toBe(false);
    expect(parseRating('3')).toBe(3);
    expect(parseRating('9')).toBeUndefined();
  });

  it('parses supported sort options', () => {
    expect(parseReviewSort('helpful')).toBe('helpful');
    expect(parseReviewSort('highest')).toBe('highest');
    expect(parseReviewSort('lowest')).toBe('lowest');
    expect(parseReviewSort('unknown')).toBe('recent');
    expect(parseReviewSort(null)).toBe('recent');
  });

  it('builds the rating distribution', () => {
    expect(buildDistribution([5, 5, 4, 2, 9])).toEqual({
      1: 0,
      2: 1,
      3: 0,
      4: 1,
      5: 2,
    });
  });

  it('calculates average and total', () => {
    expect(calculateReviewSummary([5, 4, 4, 2])).toEqual({
      average: 3.75,
      total: 4,
      distribution: { 1: 0, 2: 1, 3: 0, 4: 2, 5: 1 },
    });
    expect(calculateReviewSummary([])).toEqual({
      average: 0,
      total: 0,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    });
    expect(
      calculateReviewSummaryFromDistribution({
        1: 0,
        2: 0,
        3: 0,
        4: 0,
        5: 3,
      }),
    ).toMatchObject({ average: 5, total: 3 });
  });

  it('formats the average in pt-BR', () => {
    expect(formatRatingAverage(4.7)).toBe('4,7');
    expect(formatRatingAverage(5)).toBe('5,0');
  });

  it('labels rating values', () => {
    expect(ratingLabel(1)).toBe('1 estrela');
    expect(ratingLabel(5)).toBe('5 estrelas');
  });

  it('normalizes valid review input', () => {
    expect(
      normalizeReviewInput({
        productId: 'product-1',
        userId: 'user-1',
        rating: 4,
        title: '  Muito bom  ',
        comment: '  Produto excelente e entrega rápida.  ',
      }),
    ).toMatchObject({
      rating: 4,
      title: 'Muito bom',
      comment: 'Produto excelente e entrega rápida.',
    });
  });

  it('rejects invalid review input', () => {
    expect(
      normalizeReviewInput({
        productId: 'product-1',
        userId: 'user-1',
        rating: 0,
        comment: 'Comentário válido.',
      }),
    ).toBeNull();

    expect(
      normalizeReviewInput({
        productId: 'product-1',
        userId: 'user-1',
        rating: 5,
        comment: 'curto',
      }),
    ).toBeNull();
  });
});
