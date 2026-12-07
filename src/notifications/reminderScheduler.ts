import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { PantryItem } from '@/domain/pantry';
import { planReminders, type ReminderTime } from '@/domain/reminders';

export const EXPIRY_CHANNEL_ID = 'expiry-reminders';
/** iOS keeps at most 64 pending local notifications per app. */
export const MAX_SCHEDULED = 60;

export interface ReminderTexts {
  channelName: string;
  title: (name: string) => string;
  body: (daysLeft: number) => string;
}

export async function ensureChannel(channelName: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(EXPIRY_CHANNEL_ID, {
    name: channelName,
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export async function hasNotificationPermission(): Promise<boolean> {
  const { granted } = await Notifications.getPermissionsAsync();
  return granted;
}

export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const { granted } = await Notifications.requestPermissionsAsync();
  return granted;
}

/**
 * Replaces all scheduled reminders with a fresh plan for the given items.
 * Rebuilding from the database every time keeps notifications in step with
 * the pantry without storing notification ids next to each item.
 */
export async function syncReminders(
  items: readonly PantryItem[],
  daysBefore: number,
  texts: ReminderTexts,
  time?: ReminderTime,
  now: Date = new Date(),
): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!(await hasNotificationPermission())) return 0;
  await ensureChannel(texts.channelName);

  const plan = planReminders(items, daysBefore, now, time).slice(0, MAX_SCHEDULED);
  for (const reminder of plan) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: texts.title(reminder.itemName),
        body: texts.body(reminder.daysLeft),
        data: { itemId: reminder.itemId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminder.fireAt,
        channelId: EXPIRY_CHANNEL_ID,
      },
    });
  }
  return plan.length;
}

/** Sends one reminder a few seconds from now so the user can check notifications work. */
export async function scheduleTestReminder(title: string, body: string, channelName: string): Promise<void> {
  await ensureChannel(channelName);
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: EXPIRY_CHANNEL_ID,
    },
  });
}
