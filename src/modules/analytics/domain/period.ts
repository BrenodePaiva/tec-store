import { RANGE_PRESETS, type AnalyticsRange, type RangePreset } from './types';

export const SAO_PAULO_TIME_ZONE = 'America/Sao_Paulo';

const DEFAULT_PRESET: RangePreset = '30d';

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

type CalendarDate = Pick<ZonedParts, 'year' | 'month' | 'day'>;

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: SAO_PAULO_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const getZonedParts = (date: Date): ZonedParts => {
  const values: Record<string, string> = {};

  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      values[part.type] = part.value;
    }
  }

  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
    second: Number(values.second),
  };
};

/** Difference between the zoned wall clock and UTC, in milliseconds. */
const getZoneOffset = (date: Date): number => {
  const parts = getZonedParts(date);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );

  return asUtc - date.getTime();
};

const zonedTimeToUtc = (
  date: CalendarDate & Partial<Pick<ZonedParts, 'hour' | 'minute' | 'second'>>,
): Date => {
  const naive = Date.UTC(
    date.year,
    date.month - 1,
    date.day,
    date.hour ?? 0,
    date.minute ?? 0,
    date.second ?? 0,
  );

  let instant = new Date(naive - getZoneOffset(new Date(naive)));
  const corrected = naive - getZoneOffset(instant);

  if (corrected !== instant.getTime()) {
    instant = new Date(corrected);
  }

  return instant;
};

const addCalendarDays = (date: CalendarDate, days: number): CalendarDate => {
  const shifted = new Date(Date.UTC(date.year, date.month - 1, date.day + days));

  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
};

const firstDayOfMonth = (date: CalendarDate): CalendarDate => ({
  year: date.year,
  month: date.month,
  day: 1,
});

const firstDayOfNextMonth = (date: CalendarDate): CalendarDate =>
  date.month === 12
    ? { year: date.year + 1, month: 1, day: 1 }
    : { year: date.year, month: date.month + 1, day: 1 };

const firstDayOfPreviousMonth = (date: CalendarDate): CalendarDate =>
  date.month === 1
    ? { year: date.year - 1, month: 12, day: 1 }
    : { year: date.year, month: date.month - 1, day: 1 };

const presetDays: Partial<Record<RangePreset, number>> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

/**
 * Resolves a preset into an instant range using America/Sao_Paulo calendar
 * days. Day-based presets include today and look back `n - 1` days.
 */
export function resolveRange(preset: RangePreset, now = new Date()): AnalyticsRange {
  const today = getZonedParts(now);
  const days = presetDays[preset];

  if (days) {
    return {
      from: zonedTimeToUtc(addCalendarDays(today, -(days - 1))),
      to: zonedTimeToUtc(addCalendarDays(today, 1)),
    };
  }

  if (preset === 'current-month') {
    return {
      from: zonedTimeToUtc(firstDayOfMonth(today)),
      to: zonedTimeToUtc(firstDayOfNextMonth(today)),
    };
  }

  return {
    from: zonedTimeToUtc(firstDayOfPreviousMonth(today)),
    to: zonedTimeToUtc(firstDayOfMonth(today)),
  };
}

/** Same-length window immediately before the given range. */
export function previousRange(range: AnalyticsRange): AnalyticsRange {
  const duration = range.to.getTime() - range.from.getTime();

  return {
    from: new Date(range.from.getTime() - duration),
    to: range.from,
  };
}

/** Every local calendar day covered by the range, formatted as `YYYY-MM-DD`. */
export function eachDayInRange(range: AnalyticsRange): string[] {
  const days: string[] = [];
  let cursor: CalendarDate = getZonedParts(range.from);

  while (zonedTimeToUtc(cursor).getTime() < range.to.getTime()) {
    days.push(
      `${cursor.year}-${String(cursor.month).padStart(2, '0')}-${String(cursor.day).padStart(2, '0')}`,
    );
    cursor = addCalendarDays(cursor, 1);
  }

  return days;
}

export function parseRangePreset(value: string | string[] | undefined): RangePreset {
  const candidate = Array.isArray(value) ? value[0] : value;

  return RANGE_PRESETS.includes(candidate as RangePreset)
    ? (candidate as RangePreset)
    : DEFAULT_PRESET;
}
