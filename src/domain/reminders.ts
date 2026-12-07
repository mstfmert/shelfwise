import { addDays, atLocalTime, daysBetween, type LocalDate } from './dates';
import type { PantryItem } from './pantry';

/** Reminders fire at this local hour unless the user picks another time. */
export const REMINDER_HOUR = 9;

/** Local time of day a reminder arrives at. */
export interface ReminderTime {
  hour: number;
  minute: number;
}

const DEFAULT_TIME: ReminderTime = { hour: REMINDER_HOUR, minute: 0 };

export interface PlannedReminder {
  itemId: number;
  itemName: string;
  fireAt: Date;
  /** Days left until expiry on the day the reminder fires. */
  daysLeft: number;
}

/**
 * Plans one reminder per active item, `daysBefore` days before its expiry at
 * the chosen time of day (9:00 by default). When that moment has already
 * passed (for example an item added the day before it expires) the reminder
 * falls back to the next such time that is still on or before the expiry day. Items with no such moment
 * get no reminder: the pantry list already shows them as expiring.
 */
export function planReminders(
  items: readonly Pick<PantryItem, 'id' | 'name' | 'expiryDate' | 'state'>[],
  daysBefore: number,
  now: Date,
  time: ReminderTime = DEFAULT_TIME,
): PlannedReminder[] {
  const planned: PlannedReminder[] = [];
  for (const item of items) {
    if (item.state !== 'active') continue;
    let day: LocalDate = addDays(item.expiryDate, -Math.max(0, daysBefore));
    while (atLocalTime(day, time.hour, time.minute) <= now && day < item.expiryDate) {
      day = addDays(day, 1);
    }
    const fireAt = atLocalTime(day, time.hour, time.minute);
    if (fireAt <= now) continue;
    planned.push({
      itemId: item.id,
      itemName: item.name,
      fireAt,
      daysLeft: daysBetween(day, item.expiryDate),
    });
  }
  return planned.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
}
