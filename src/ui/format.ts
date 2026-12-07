import type { TFunction } from 'i18next';

import { atLocalTime, type LocalDate } from '@/domain/dates';

/** "Expires tomorrow", "Expired 3 days ago", … */
export function expiryText(t: TFunction, daysLeft: number): string {
  if (daysLeft === 0) return t('pantry.expiresToday');
  if (daysLeft > 0) return t('pantry.expiresIn', { count: daysLeft });
  return t('pantry.expiredAgo', { count: -daysLeft });
}

export function formatDate(value: LocalDate, language: string): string {
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric' }).format(
    atLocalTime(value, 12),
  );
}

/** Month key `YYYY-MM` → "Dec" (short) or "December 2026" (long, for screen readers). */
export function formatMonth(month: string, language: string, style: 'short' | 'long'): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const options: Intl.DateTimeFormatOptions =
    style === 'short' ? { month: 'short' } : { month: 'long', year: 'numeric' };
  return new Intl.DateTimeFormat(language, options).format(new Date(y, m - 1, 15));
}

export const formatMonthShort = (month: string, language: string) => formatMonth(month, language, 'short');
export const formatMonthLong = (month: string, language: string) => formatMonth(month, language, 'long');

export function formatPercent(ratio: number, language: string): string {
  return new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 0 }).format(ratio);
}

/** Amount with its unit symbol, e.g. "10.6 g". Unit symbols are the same in every supported language. */
export function formatAmount(value: number, unit: 'kcal' | 'g', language: string): string {
  return `${formatNumber(value, language)} ${unit}`;
}

export function formatNumber(value: number, language: string): string {
  return new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(value);
}
