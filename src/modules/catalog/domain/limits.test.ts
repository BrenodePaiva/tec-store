import { describe, expect, it } from 'vitest';

import { resolveCatalogLimit } from './limits';

describe('storefront catalog limits', () => {
  it('falls back for missing or non-finite values', () => {
    expect(resolveCatalogLimit(undefined, 24)).toBe(24);
    expect(resolveCatalogLimit(Number.POSITIVE_INFINITY, 24)).toBe(24);
  });

  it('normalizes explicit limits to a positive integer', () => {
    expect(resolveCatalogLimit(0, 24)).toBe(1);
    expect(resolveCatalogLimit(-5, 24)).toBe(1);
    expect(resolveCatalogLimit(8.9, 24)).toBe(8);
  });
});
