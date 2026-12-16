export const SEARCH_MAX_QUERY_LENGTH = 120;
export const SEARCH_MAX_TERMS = 5;
export const SEARCH_DEFAULT_LIMIT = 24;
export const SEARCH_MAX_LIMIT = 48;

/**
 * Produces the canonical search query used both for cache keys and database
 * lookups: trimmed, whitespace-collapsed, lowercased and length-bounded.
 */
export function normalizeProductSearchQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toLowerCase().slice(0, SEARCH_MAX_QUERY_LENGTH).trim();
}

export function buildProductSearchTerms(normalizedQuery: string): string[] {
  return normalizedQuery.split(' ').filter(Boolean).slice(0, SEARCH_MAX_TERMS);
}

export function resolveProductSearchLimit(limit?: number): number {
  if (limit === undefined || !Number.isFinite(limit)) {
    return SEARCH_DEFAULT_LIMIT;
  }

  return Math.min(Math.max(1, Math.trunc(limit)), SEARCH_MAX_LIMIT);
}
