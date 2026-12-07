import type { LocalDate } from './dates';
import type { ItemState } from './pantry';
import { planReminders } from './reminders';

const item = (id: number, expiryDate: string, state: ItemState = 'active') => ({
  id,
  name: `Item ${id}`,
  expiryDate: expiryDate as LocalDate,
  state,
});

describe('planReminders', () => {
  const now = new Date(2026, 11, 7, 15, 0); // 7 Dec 2026, 15:00 local time

  it('schedules N days before expiry at 9:00 local time', () => {
    const [reminder] = planReminders([item(1, '2026-12-20')], 2, now);
    expect(reminder?.fireAt).toEqual(new Date(2026, 11, 18, 9, 0));
    expect(reminder?.daysLeft).toBe(2);
  });

  it('falls back to the next 9:00 when the planned moment has passed', () => {
    const [reminder] = planReminders([item(1, '2026-12-09')], 3, now);
    expect(reminder?.fireAt).toEqual(new Date(2026, 11, 8, 9, 0));
    expect(reminder?.daysLeft).toBe(1);
  });

  it('reminds on the expiry morning when that is the only moment left', () => {
    const [reminder] = planReminders([item(1, '2026-12-08')], 5, now);
    expect(reminder?.fireAt).toEqual(new Date(2026, 11, 8, 9, 0));
    expect(reminder?.daysLeft).toBe(0);
  });

  it('skips items expiring today after 9:00, expired items and resolved items', () => {
    expect(
      planReminders([item(1, '2026-12-07'), item(2, '2026-12-01'), item(3, '2026-12-30', 'used')], 1, now),
    ).toEqual([]);
  });

  it('orders reminders by time', () => {
    const ids = planReminders([item(1, '2026-12-30'), item(2, '2026-12-15')], 1, now).map((r) => r.itemId);
    expect(ids).toEqual([2, 1]);
  });

  it('uses the time of day the user picked', () => {
    const [reminder] = planReminders([item(1, '2026-12-20')], 2, now, { hour: 18, minute: 30 });
    expect(reminder?.fireAt).toEqual(new Date(2026, 11, 18, 18, 30));
  });
});
