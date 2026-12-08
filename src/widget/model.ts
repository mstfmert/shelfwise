import type { TFunction } from 'i18next';

import type { LocalDate } from '@/domain/dates';
import {
  countByStatus,
  daysUntilExpiry,
  getExpiryStatus,
  sortByExpiry,
  type ExpiryStatus,
} from '@/domain/expiry';
import type { PantryItem, StorageLocation } from '@/domain/pantry';
import { expiryText } from '@/ui/format';

/** The name the widget is registered under in app.json. */
export const USE_SOON_WIDGET = 'UseSoon';

export interface WidgetRow {
  id: number;
  name: string;
  detail: string;
  status: ExpiryStatus;
  location: StorageLocation;
}

export interface UseSoonModel {
  title: string;
  /** "2 need attention" or "All fresh". */
  summary: string;
  rows: WidgetRow[];
  /** Items left out for lack of room. */
  more: string | null;
  /** Shown instead of rows when the pantry is empty. */
  empty: { title: string; body: string } | null;
  /** What a screen reader says for the whole widget. */
  label: string;
}

const HEADER_DP = 44;
const ROW_DP = 34;
const PADDING_DP = 24;
export const MAX_ROWS = 6;

/** How many item rows fit in a widget of this height (dp). */
export function rowsForHeight(height: number): number {
  return Math.max(1, Math.min(MAX_ROWS, Math.floor((height - HEADER_DP - PADDING_DP) / ROW_DP)));
}

/** What the "Use soon" widget shows: the items to use first, soonest expiry first. */
export function buildUseSoonModel(
  items: readonly PantryItem[],
  today: LocalDate,
  t: TFunction,
  maxRows: number,
): UseSoonModel {
  const active = sortByExpiry(items.filter((item) => item.state === 'active'));
  const counts = countByStatus(active, today);
  const attention = counts.expired + counts.soon;
  const title = t('widget.title');

  if (active.length === 0) {
    const empty = { title: t('widget.emptyTitle'), body: t('widget.emptyBody') };
    return {
      title,
      summary: '',
      rows: [],
      more: null,
      empty,
      label: `${title}. ${empty.title}. ${empty.body}`,
    };
  }

  const rows = active.slice(0, maxRows).map((item) => ({
    id: item.id,
    name: item.name,
    detail: expiryText(t, daysUntilExpiry(item.expiryDate, today)),
    status: getExpiryStatus(item.expiryDate, today),
    location: item.location,
  }));
  const hidden = active.length - rows.length;
  const summary = attention > 0 ? t('widget.attention', { count: attention }) : t('widget.allFresh');
  const label = [title, summary, ...rows.map((row) => `${row.name}, ${row.detail}`)].join('. ');
  return {
    title,
    summary,
    rows,
    more: hidden > 0 ? t('widget.more', { count: hidden }) : null,
    empty: null,
    label,
  };
}
