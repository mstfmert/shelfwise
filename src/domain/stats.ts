import { monthKey, type LocalDate } from './dates';
import type { PantryItem } from './pantry';

export interface MonthOutcome {
  /** `YYYY-MM` */
  month: string;
  used: number;
  wasted: number;
}

function previousMonths(today: LocalDate, count: number): string[] {
  const [y, m] = today.split('-').map(Number) as [number, number];
  const months: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const index = y * 12 + (m - 1) - offset;
    const year = Math.floor(index / 12);
    const month = (index % 12) + 1;
    months.push(`${year}-${month.toString().padStart(2, '0')}`);
  }
  return months;
}

/**
 * Used and wasted item counts per month for the last `monthCount` months
 * (current month last). Quantities are summed, so "3 yoghurts" counts as 3.
 */
export function monthlyOutcomes(
  items: readonly Pick<PantryItem, 'state' | 'resolvedAt' | 'quantity'>[],
  today: LocalDate,
  monthCount = 6,
): MonthOutcome[] {
  const months = previousMonths(today, monthCount);
  const byMonth = new Map<string, MonthOutcome>(
    months.map((month) => [month, { month, used: 0, wasted: 0 }]),
  );
  for (const item of items) {
    if (item.state === 'active' || item.resolvedAt === null) continue;
    const bucket = byMonth.get(monthKey(item.resolvedAt));
    if (bucket) bucket[item.state] += item.quantity;
  }
  return months.map((month) => byMonth.get(month) ?? { month, used: 0, wasted: 0 });
}

/** Share of resolved items that were wasted, from 0 to 1. `null` when nothing was resolved yet. */
export function wasteRate(outcomes: readonly MonthOutcome[]): number | null {
  let used = 0;
  let wasted = 0;
  for (const outcome of outcomes) {
    used += outcome.used;
    wasted += outcome.wasted;
  }
  const total = used + wasted;
  return total === 0 ? null : wasted / total;
}
