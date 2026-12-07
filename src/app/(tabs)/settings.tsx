import Constants from 'expo-constants';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';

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
import { spacing, usePalette } from '@/ui/theme';

const LANGUAGE_OPTIONS: LanguagePreference[] = ['system', ...SUPPORTED_LANGUAGES];

export default function SettingsScreen() {
  const { t } = useTranslation();
  const palette = usePalette();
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
});
