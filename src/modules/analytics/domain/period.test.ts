import { describe, expect, it } from 'vitest';

import { eachDayInRange, parseRangePreset, previousRange, resolveRange } from './period';

const NOW = new Date('2026-12-08T15:00:00.000Z'); // 12:00 in America/Sao_Paulo

describe('resolveRange', () => {
  it('resolves day presets using São Paulo calendar days', () => {
    const range = resolveRange('7d', NOW);

    expect(range.from.toISOString()).toBe('2026-12-02T03:00:00.000Z');
    expect(range.to.toISOString()).toBe('2026-12-09T03:00:00.000Z');
  });

  it('resolves the current month', () => {
    const range = resolveRange('current-month', NOW);

    expect(range.from.toISOString()).toBe('2026-12-01T03:00:00.000Z');
    expect(range.to.toISOString()).toBe('2027-01-01T03:00:00.000Z');
  });

  it('resolves the previous month', () => {
    const range = resolveRange('previous-month', NOW);

    expect(range.from.toISOString()).toBe('2026-11-01T03:00:00.000Z');
    expect(range.to.toISOString()).toBe('2026-12-01T03:00:00.000Z');
  });
});

describe('previousRange', () => {
  it('returns the same-length window immediately before', () => {
    const range = resolveRange('7d', NOW);
    const previous = previousRange(range);

    expect(previous.from.toISOString()).toBe('2026-11-25T03:00:00.000Z');
    expect(previous.to.toISOString()).toBe('2026-12-02T03:00:00.000Z');
  });
});

describe('eachDayInRange', () => {
  it('lists every local day in the range', () => {
    const days = eachDayInRange(resolveRange('7d', NOW));

    expect(days).toHaveLength(7);
    expect(days[0]).toBe('2026-12-02');
    expect(days.at(-1)).toBe('2026-12-08');
  });
});

describe('parseRangePreset', () => {
  it('accepts a valid preset', () => {
    expect(parseRangePreset('90d')).toBe('90d');
  });

  it('reads the first value when searchParams returns an array', () => {
    expect(parseRangePreset(['7d', '90d'])).toBe('7d');
  });

  it('falls back to 30 days for missing or invalid values', () => {
    expect(parseRangePreset(undefined)).toBe('30d');
    expect(parseRangePreset('bogus')).toBe('30d');
  });
});
