import { daysBetween, type LocalDate } from './dates';
import type { PantryItem } from './pantry';

export type ExpiryStatus = 'expired' | 'soon' | 'fresh';
export type ExpiryFilter = 'all' | ExpiryStatus;

/** Items expiring within this many days (today included) count as "soon". */
export const SOON_THRESHOLD_DAYS = 3;

export function daysUntilExpiry(expiryDate: LocalDate, today: LocalDate): number {
  return daysBetween(today, expiryDate);
}

/**
 * An item is still good on its expiry day, so it only counts as expired
 * from the day after.
 */
export function getExpiryStatus(
  expiryDate: LocalDate,
  today: LocalDate,
  soonThreshold: number = SOON_THRESHOLD_DAYS,
): ExpiryStatus {
  const days = daysUntilExpiry(expiryDate, today);
  if (days < 0) return 'expired';
  if (days <= soonThreshold) return 'soon';
  return 'fresh';
}

/** Soonest expiry first; ties broken by name so the order is stable. */
export function sortByExpiry<T extends Pick<PantryItem, 'expiryDate' | 'name' | 'id'>>(
  items: readonly T[],
): T[] {
  return [...items].sort(
    (a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.name.localeCompare(b.name) || a.id - b.id,
  );
}

export function filterByExpiry<T extends Pick<PantryItem, 'expiryDate'>>(
  items: readonly T[],
  filter: ExpiryFilter,
  today: LocalDate,
): T[] {
  if (filter === 'all') return [...items];
  return items.filter((item) => getExpiryStatus(item.expiryDate, today) === filter);
}

export function countByStatus(
  items: readonly Pick<PantryItem, 'expiryDate'>[],
  today: LocalDate,
): Record<ExpiryStatus, number> {
  const counts: Record<ExpiryStatus, number> = { expired: 0, soon: 0, fresh: 0 };
  for (const item of items) counts[getExpiryStatus(item.expiryDate, today)] += 1;
  return counts;
}
