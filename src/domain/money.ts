import { monthKey, type LocalDate } from './dates';
import type { PantryItem } from './pantry';

/** Highest price accepted for one item, in minor units: 99 999.99. */
export const MAX_PRICE_CENTS = 9_999_999;

/**
 * Reads a price typed by the user ("2,49", "2.49", "1 299,00", "€3") into
 * minor units. Returns `null` for an empty field and `'invalid'` for
 * anything that is not a non-negative amount with at most two decimals.
 */
export function parsePrice(text: string): number | null | 'invalid' {
  const cleaned = text.replace(/[\s  ]/g, '').replace(/[^\d.,]/g, '');
  if (text.trim() === '') return null;
  if (cleaned === '') return 'invalid';
  // The last separator is the decimal one when two or fewer digits follow it.
  const match = /^(.*?)(?:[.,](\d{1,2}))?$/.exec(cleaned);
  if (!match) return 'invalid';
  const whole = (match[1] ?? '').replace(/[.,]/g, '');
  if (!/^\d*$/.test(whole) || (whole === '' && match[2] === undefined)) return 'invalid';
  const cents = Number(whole || '0') * 100 + Number((match[2] ?? '0').padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents > MAX_PRICE_CENTS) return 'invalid';
  return cents;
}

/** Writes minor units back as text for an input field, e.g. 249 → "2.49" (with the locale's separator). */
export function priceToInput(cents: number | null, decimalSeparator = '.'): string {
  if (cents === null) return '';
  const whole = Math.floor(cents / 100);
  const fraction = (cents % 100).toString().padStart(2, '0');
  return `${whole}${decimalSeparator}${fraction}`;
}

/**
 * The share of an item's price that goes with `amount` of its `quantity`
 * pieces, rounded to whole cents. The rest stays with the item, so the two
 * parts always add up to the original price.
 */
export function splitPrice(priceCents: number | null, amount: number, quantity: number): number | null {
  if (priceCents === null || quantity <= 0) return null;
  if (amount >= quantity) return priceCents;
  return Math.round((priceCents * amount) / quantity);
}

export interface MoneySummary {
  usedCents: number;
  wastedCents: number;
  /** Resolved items that had no price, so the totals leave them out. */
  unpriced: number;
}

/** What used and wasted items were worth, for those resolved on or after `since`. */
export function moneySince(
  items: readonly Pick<PantryItem, 'state' | 'resolvedAt' | 'priceCents'>[],
  since: LocalDate,
): MoneySummary {
  const summary: MoneySummary = { usedCents: 0, wastedCents: 0, unpriced: 0 };
  for (const item of items) {
    if (item.state === 'active' || item.resolvedAt === null || item.resolvedAt < since) continue;
    if (item.priceCents === null) {
      summary.unpriced += 1;
      continue;
    }
    if (item.state === 'used') summary.usedCents += item.priceCents;
    else summary.wastedCents += item.priceCents;
  }
  return summary;
}

/** First day of the month `today` falls in. */
export function startOfMonth(today: LocalDate): LocalDate {
  return `${monthKey(today)}-01` as LocalDate;
}
