import { describe, expect, it } from 'vitest';

import {
  hasActiveFilters,
  parseAdminProductFilters,
  parseAdminProductsPage,
} from '@/modules/catalog/application/filters';

describe('admin product filters', () => {
  it('parses single values and trims them', () => {
    expect(
      parseAdminProductFilters({
        q: '  teclado  ',
        category: 'perifericos',
        status: 'active',
        stock: 'in',
      }),
    ).toEqual({
      q: 'teclado',
      category: 'perifericos',
      status: 'active',
      stock: 'in',
    });
  });

  it('uses the first value when the query param is an array', () => {
    expect(parseAdminProductFilters({ q: ['mouse', 'teclado'] })).toEqual({ q: 'mouse' });
  });

  it('drops empty and invalid values', () => {
    expect(parseAdminProductFilters({ q: '   ', status: 'unknown', stock: 'maybe' })).toEqual({});
  });

  it('detects active filters', () => {
    expect(hasActiveFilters({})).toBe(false);
    expect(hasActiveFilters({ q: 'mouse' })).toBe(true);
    expect(hasActiveFilters({ category: 'audio' })).toBe(true);
    expect(hasActiveFilters({ status: 'active' })).toBe(true);
    expect(hasActiveFilters({ stock: 'out' })).toBe(true);
  });

  it('parses the page number defensively', () => {
    expect(parseAdminProductsPage({})).toBe(1);
    expect(parseAdminProductsPage({ page: '3' })).toBe(3);
    expect(parseAdminProductsPage({ page: '0' })).toBe(1);
    expect(parseAdminProductsPage({ page: '-2' })).toBe(1);
    expect(parseAdminProductsPage({ page: 'abc' })).toBe(1);
  });
});
