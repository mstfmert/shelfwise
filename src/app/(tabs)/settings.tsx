import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import Constants from 'expo-constants';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { useBackup } from '@/data/useBackup';
import { LANGUAGE_NAMES, SUPPORTED_LANGUAGES, type LanguagePreference } from '@/i18n';
import {
  hasNotificationPermission,
  requestNotificationPermission,
  scheduleTestReminder,
} from '@/notifications/reminderScheduler';
import { REMINDER_DAY_OPTIONS, useSettingsStore } from '@/state/settingsStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { Chip } from '@/ui/components/Chip';
import { IconTitle } from '@/ui/components/IconTitle';
import { formatTime } from '@/ui/format';
import { spacing, usePalette } from '@/ui/theme';

const LANGUAGE_OPTIONS: LanguagePreference[] = ['system', ...SUPPORTED_LANGUAGES];

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const reminderHour = useSettingsStore((s) => s.reminderHour);
  const reminderMinute = useSettingsStore((s) => s.reminderMinute);
  const setReminderTime = useSettingsStore((s) => s.setReminderTime);
  const replayOnboarding = useSettingsStore((s) => s.replayOnboarding);
  const backup = useBackup();
  const [showTimePicker, setShowTimePicker] = useState(false);
  const time = formatTime(reminderHour, reminderMinute, i18n.language);

  const onTimePicked = (event: DateTimePickerEvent, date?: Date) => {
    setShowTimePicker(Platform.OS === 'ios');
    if (event.type === 'set' && date) setReminderTime(date.getHours(), date.getMinutes());
  };
  const daysBefore = useSettingsStore((s) => s.reminderDaysBefore);
  const setDaysBefore = useSettingsStore((s) => s.setReminderDaysBefore);
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  const bumpReminders = useSettingsStore((s) => s.bumpReminders);
  const [notificationsAllowed, setNotificationsAllowed] = useState<boolean | null>(null);

  useFocusEffect(
    useCallback(() => {
      void hasNotificationPermission().then(setNotificationsAllowed);
    }, []),
  );

  const enableNotifications = async () => {
    const granted = await requestNotificationPermission();
    setNotificationsAllowed(granted);
    if (granted) bumpReminders();
    else void Linking.openSettings();
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card>
        <IconTitle icon="bell-outline" title={t('settings.reminders')} />
        <AppText muted>{t('settings.remindersBody')}</AppText>
        {notificationsAllowed === false ? (
          <View style={styles.group} testID="notifications-off">
            <AppText color={palette.danger}>{t('settings.permissionOff')}</AppText>
            <Button
              label={t('settings.enableNotifications')}
              icon="bell-ring-outline"
              onPress={() => void enableNotifications()}
            />
          </View>
        ) : null}
        <AppText variant="label">{t('settings.daysBefore')}</AppText>
        <View style={styles.chips}>
          {REMINDER_DAY_OPTIONS.map((days) => (
            <Chip
              key={days}
              label={t('settings.daysBeforeValue', { count: days })}
              selected={daysBefore === days}
              onPress={() => setDaysBefore(days)}
              testID={`days-before-${days}`}
            />
          ))}
        </View>
        <AppText variant="label">{t('settings.reminderTime')}</AppText>
        <Button
          label={time}
          icon="clock-outline"
          variant="secondary"
          accessibilityLabel={t('settings.reminderTimeLabel', { time })}
          accessibilityHint={t('settings.reminderTimeHint')}
          onPress={() => setShowTimePicker(true)}
          style={styles.timeButton}
          testID="reminder-time"
        />
        {showTimePicker ? (
          <DateTimePicker
            value={new Date(2000, 0, 1, reminderHour, reminderMinute)}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onTimePicked}
          />
        ) : null}
        {notificationsAllowed ? (
          <Button
            label={t('settings.testReminder')}
            icon="bell-outline"
            variant="secondary"
            testID="test-reminder"
            onPress={() =>
              void scheduleTestReminder(
                t('notifications.testTitle'),
                t('notifications.testBody'),
                t('notifications.channelName'),
              )
            }
          />
        ) : null}
      </Card>

      <Card>
        <IconTitle icon="translate" title={t('settings.language')} />
        <View style={styles.chips}>
          {LANGUAGE_OPTIONS.map((option) => (
            <Chip
              key={option}
              label={option === 'system' ? t('settings.languageSystem') : LANGUAGE_NAMES[option]}
              selected={language === option}
              onPress={() => setLanguage(option)}
              testID={`language-${option}`}
            />
          ))}
        </View>
      </Card>

      <Card testID="backup-card">
        <IconTitle icon="cloud-lock-outline" title={t('settings.backup')} />
        <AppText muted>{t('settings.backupBody')}</AppText>
        <View style={styles.buttons}>
          <Button
            label={t('settings.backupExport')}
            icon="export-variant"
            variant="tonal"
            loading={backup.busy === 'export'}
            disabled={backup.busy !== null}
            onPress={() => void backup.exportBackup()}
            testID="backup-export"
          />
          <Button
            label={t('settings.backupRestore')}
            icon="file-restore-outline"
            variant="secondary"
            loading={backup.busy === 'restore'}
            disabled={backup.busy !== null}
            onPress={() => void backup.restoreBackup()}
            testID="backup-restore"
          />
        </View>
      </Card>

      <Card>
        <IconTitle icon="information-outline" title={t('settings.about')} />
        <AppText muted>{t('settings.aboutBody')}</AppText>
        <Button
          label={t('settings.openFoodFacts')}
          icon="open-in-new"
          variant="tonal"
          accessibilityRole="link"
          onPress={() => void Linking.openURL('https://world.openfoodfacts.org')}
        />
        <Button
          label={t('settings.showIntro')}
          icon="book-open-page-variant-outline"
          variant="ghost"
          onPress={replayOnboarding}
          testID="show-intro"
        />
        <AppText variant="caption" muted>
          {t('settings.version', { version: Constants.expoConfig?.version ?? '0.0.0' })}
        </AppText>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl * 3 },
  group: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  timeButton: { alignSelf: 'flex-start' },
  // Stacked: German and Turkish labels are too long for two buttons side by side.
  buttons: { gap: spacing.sm },
});
