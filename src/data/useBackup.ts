import { useQueryClient } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, AppState } from 'react-native';

import { toLocalDate } from '@/domain/dates';
import { backupFileName, createBackup, parseBackup, type Backup } from '@/domain/backup';
import { reportError } from '@/monitoring/sentry';
import { useSettingsStore } from '@/state/settingsStore';
import { useToastStore } from '@/state/toastStore';
import { formatDate } from '@/ui/format';
import { haptics } from '@/ui/haptics';

import { useRepositories } from './database';

const MIME_TYPE = 'application/json';

/**
 * Resolves once the app is in front again. The system file picker covers the app, and on
 * Android a dialog opened before the app has resumed only appears after the next touch.
 */
function whenActive(): Promise<void> {
  const settle = (resolve: () => void) => setTimeout(resolve, 250);
  if (AppState.currentState === 'active') return new Promise(settle);
  return new Promise((resolve) => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status !== 'active') return;
      subscription.remove();
      settle(resolve);
    });
  });
}

/** Saves everything to a JSON file the user can share, and brings such a file back. */
export function useBackup() {
  const { t, i18n } = useTranslation();
  const { backups } = useRepositories();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.show);
  const [busy, setBusy] = useState<'export' | 'restore' | null>(null);

  const exportBackup = useCallback(async () => {
    setBusy('export');
    try {
      const { pantry, shopping } = await backups.exportAll();
      const { reminderDaysBefore, reminderHour, reminderMinute } = useSettingsStore.getState();
      const now = new Date();
      const backup = createBackup(
        pantry,
        shopping,
        { reminderDaysBefore, reminderHour, reminderMinute },
        now,
      );
      const file = new File(Paths.cache, backupFileName(toLocalDate(now)));
      if (file.exists) file.delete();
      file.create();
      await file.write(JSON.stringify(backup, null, 2));
      await Sharing.shareAsync(file.uri, {
        mimeType: MIME_TYPE,
        dialogTitle: t('settings.backupShareTitle'),
        UTI: 'public.json',
      });
    } catch (error) {
      reportError(error, { area: 'backup-export' });
      showToast({ message: t('settings.backupError') });
    } finally {
      setBusy(null);
    }
  }, [backups, showToast, t]);

  const apply = useCallback(
    async (backup: Backup) => {
      setBusy('restore');
      try {
        await backups.restoreAll(backup);
        const settings = backup.settings ?? {};
        const store = useSettingsStore.getState();
        if (settings.reminderDaysBefore !== undefined)
          store.setReminderDaysBefore(settings.reminderDaysBefore);
        if (settings.reminderHour !== undefined) {
          store.setReminderTime(settings.reminderHour, settings.reminderMinute ?? 0);
        }
        await queryClient.invalidateQueries();
        store.bumpReminders();
        haptics.success();
        showToast({ message: t('settings.restored') });
      } catch (error) {
        reportError(error, { area: 'backup-restore' });
        showToast({ message: t('settings.restoreError.invalid') });
      } finally {
        setBusy(null);
      }
    },
    [backups, queryClient, showToast, t],
  );

  const restoreBackup = useCallback(async () => {
    let text: string;
    // Busy from the start: on Android the picker's result can arrive a few seconds after it closes,
    // and reading from a document provider takes a moment too. Show that something is happening.
    setBusy('restore');
    try {
      const picked = await File.pickFileAsync({ mimeTypes: [MIME_TYPE, 'text/plain', '*/*'] });
      if (picked.canceled) return;
      text = await picked.result.text();
      await whenActive();
    } catch (error) {
      reportError(error, { area: 'backup-read' });
      showToast({ message: t('settings.restoreError.read') });
      return;
    } finally {
      setBusy(null);
    }
    const parsed = parseBackup(text);
    if (!parsed.ok) {
      haptics.warning();
      showToast({ message: t(`settings.restoreError.${parsed.error}`) });
      return;
    }
    const { backup } = parsed;
    const exported = new Date(backup.exportedAt);
    const date = Number.isNaN(exported.getTime())
      ? backup.exportedAt
      : formatDate(toLocalDate(exported), i18n.language);
    Alert.alert(
      t('settings.restoreConfirmTitle'),
      t('settings.restoreConfirmBody', {
        date,
        pantry: backup.pantry.length,
        shopping: backup.shopping.length,
      }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('settings.restoreConfirm'), style: 'destructive', onPress: () => void apply(backup) },
      ],
    );
  }, [apply, i18n.language, showToast, t]);

  return { exportBackup, restoreBackup, busy };
}
