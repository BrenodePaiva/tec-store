import { describe, expect, it } from 'vitest';

import {
  SEARCH_DEFAULT_LIMIT,
  SEARCH_MAX_LIMIT,
  SEARCH_MAX_QUERY_LENGTH,
  SEARCH_MAX_TERMS,
  buildProductSearchTerms,
  normalizeProductSearchQuery,
  resolveProductSearchLimit,
} from './search';

describe('catalog search helpers', () => {
  it('normalizes queries for cache keys and lookups', () => {
    expect(normalizeProductSearchQuery('  Mouse   GAMER  ')).toBe('mouse gamer');
    expect(normalizeProductSearchQuery('   ')).toBe('');
  });

  it('bounds query length and terms', () => {
    const longQuery = 'a'.repeat(SEARCH_MAX_QUERY_LENGTH + 50);

    expect(normalizeProductSearchQuery(longQuery)).toHaveLength(SEARCH_MAX_QUERY_LENGTH);
    expect(buildProductSearchTerms('um dois tres quatro cinco seis sete')).toEqual([
      'um',
      'dois',
      'tres',
      'quatro',
      'cinco',
    ]);
    expect(buildProductSearchTerms('um dois tres quatro cinco seis sete')).toHaveLength(
      SEARCH_MAX_TERMS,
    );
  });

  it('uses a bounded default and maximum result limit', () => {
    expect(resolveProductSearchLimit()).toBe(SEARCH_DEFAULT_LIMIT);
    expect(resolveProductSearchLimit(Number.NaN)).toBe(SEARCH_DEFAULT_LIMIT);
    expect(resolveProductSearchLimit(0)).toBe(1);
    expect(resolveProductSearchLimit(10.9)).toBe(10);
    expect(resolveProductSearchLimit(SEARCH_MAX_LIMIT + 10)).toBe(SEARCH_MAX_LIMIT);
  });
});
