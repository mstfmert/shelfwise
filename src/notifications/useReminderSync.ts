import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { useActiveItems } from '@/data/queries';
import { reportError } from '@/monitoring/sentry';
import { useSettingsStore } from '@/state/settingsStore';

import { syncReminders } from './reminderScheduler';

/** Keeps scheduled reminders in step with the pantry, the setting and the language. */
export function useReminderSync(permissionVersion: number): void {
  const { data: items } = useActiveItems();
  const daysBefore = useSettingsStore((s) => s.reminderDaysBefore);
  const hour = useSettingsStore((s) => s.reminderHour);
  const minute = useSettingsStore((s) => s.reminderMinute);
  const { t, i18n } = useTranslation();

  useEffect(() => {
    if (!items) return;
    syncReminders(
      items,
      daysBefore,
      {
        channelName: t('notifications.channelName'),
        title: (name) => t('notifications.title', { name }),
        body: (count) =>
          count === 0 ? t('notifications.bodyToday') : t('notifications.bodyDays', { count }),
      },
      { hour, minute },
    ).catch((error: unknown) => reportError(error, { area: 'reminders' }));
  }, [items, daysBefore, hour, minute, t, i18n.language, permissionVersion]);
}
