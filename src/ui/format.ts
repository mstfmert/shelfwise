import { getLocales } from 'expo-localization';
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

/** The device's currency (from its region), or euros when it has none. */
export function deviceCurrency(): string {
  return getLocales().find((locale) => locale.currencyCode)?.currencyCode ?? 'EUR';
}

/** Minor units as money, e.g. 249 → "$2.49" or "2,49 €". */
export function formatMoney(cents: number, language: string, currency: string = deviceCurrency()): string {
  return new Intl.NumberFormat(language, { style: 'currency', currency }).format(cents / 100);
}

/** "." or "," — what the language writes between whole and decimal parts. */
export function decimalSeparator(language: string): string {
  return (
    new Intl.NumberFormat(language).formatToParts(1.5).find((part) => part.type === 'decimal')?.value ?? '.'
  );
}

/** "09:00" or "9:00 AM", as the language writes times. */
export function formatTime(hour: number, minute: number, language: string): string {
  return new Intl.DateTimeFormat(language, { hour: 'numeric', minute: '2-digit' }).format(
    new Date(2026, 0, 1, hour, minute),
  );
}
