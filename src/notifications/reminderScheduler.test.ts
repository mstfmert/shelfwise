import * as Notifications from 'expo-notifications';

import type { LocalDate } from '@/domain/dates';
import type { PantryItem } from '@/domain/pantry';

import { EXPIRY_CHANNEL_ID, MAX_SCHEDULED, syncReminders } from './reminderScheduler';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date', TIME_INTERVAL: 'timeInterval' },
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  setNotificationChannelAsync: jest.fn(async () => null),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
}));

const mocked = jest.mocked(Notifications);

const texts = {
  channelName: 'Expiry reminders',
  title: (name: string) => `${name} expires soon`,
  body: (days: number) => `${days} days left`,
};

function item(id: number, expiryDate: string): PantryItem {
  return {
    id,
    barcode: null,
    name: `Item ${id}`,
    brand: null,
    imageUrl: null,
    quantity: 1,
    expiryDate: expiryDate as LocalDate,
    addedAt: '2026-12-01' as LocalDate,
    location: 'fridge',
    priceCents: null,
    state: 'active',
    resolvedAt: null,
  };
}

const now = new Date(2026, 11, 7, 12, 0);

beforeEach(() => jest.clearAllMocks());

describe('syncReminders', () => {
  it('replaces existing reminders with one per item', async () => {
    const count = await syncReminders(
      [item(1, '2026-12-20'), item(2, '2026-12-10')],
      2,
      texts,
      undefined,
      now,
    );

    expect(count).toBe(2);
    expect(mocked.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(mocked.scheduleNotificationAsync).toHaveBeenNthCalledWith(1, {
      content: { title: 'Item 2 expires soon', body: '2 days left', data: { itemId: 2 } },
      trigger: { type: 'date', date: new Date(2026, 11, 8, 9, 0), channelId: EXPIRY_CHANNEL_ID },
    });
  });

  it('only cancels when notifications are not allowed', async () => {
    mocked.getPermissionsAsync.mockResolvedValueOnce({
      granted: false,
      canAskAgain: true,
    } as Notifications.NotificationPermissionsStatus);

    await expect(syncReminders([item(1, '2026-12-20')], 2, texts, undefined, now)).resolves.toBe(0);
    expect(mocked.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('stays under the platform limit of pending notifications', async () => {
    const many = Array.from({ length: 80 }, (_, i) => item(i + 1, '2026-12-30'));
    await expect(syncReminders(many, 1, texts, undefined, now)).resolves.toBe(MAX_SCHEDULED);
    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledTimes(MAX_SCHEDULED);
  });
});
