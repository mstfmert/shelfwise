/**
 * Calendar dates without a time of day, stored as `YYYY-MM-DD` strings.
 *
 * Expiry dates are printed on packaging as plain calendar days, so they are
 * kept as strings and compared by day count. This avoids time zone and
 * daylight saving bugs that come from storing them as timestamps.
 */
export type LocalDate = string & { readonly __brand: 'LocalDate' };

const LOCAL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

function pad(value: number): string {
  return value.toString().padStart(2, '0');
}

/** The calendar day of `date` in the device's time zone. */
export function toLocalDate(date: Date): LocalDate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` as LocalDate;
}

/** Returns the parsed date, or `null` when the string is not a real calendar day. */
export function parseLocalDate(value: string): LocalDate | null {
  const match = LOCAL_DATE_PATTERN.exec(value);
  if (!match) return null;
  const [, y, m, d] = match;
  const year = Number(y);
  const month = Number(m);
  const day = Number(d);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    return null;
  }
  return value as LocalDate;
}

function toUtcMidnight(value: LocalDate): number {
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
}

/** Whole days from `from` to `to`. Negative when `to` is earlier. */
export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtcMidnight(to) - toUtcMidnight(from)) / MS_PER_DAY);
}

export function addDays(value: LocalDate, days: number): LocalDate {
  const shifted = new Date(toUtcMidnight(value) + days * MS_PER_DAY);
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}` as LocalDate;
}

/** A `Date` at the given local hour of a calendar day, in the device's time zone. */
export function atLocalTime(value: LocalDate, hour: number, minute = 0): Date {
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, hour, minute, 0, 0);
}

/** `YYYY-MM` month key of a calendar day. */
export function monthKey(value: LocalDate): string {
  return value.slice(0, 7);
}
