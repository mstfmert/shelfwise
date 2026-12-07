import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { REMINDER_HOUR } from '@/domain/reminders';
import type { LanguagePreference } from '@/i18n';

export const REMINDER_DAY_OPTIONS = [1, 2, 3, 5, 7] as const;

interface SettingsState {
  reminderDaysBefore: number;
  /** Local time reminders arrive at. */
  reminderHour: number;
  reminderMinute: number;
  language: LanguagePreference;
  setReminderDaysBefore: (days: number) => void;
  setReminderTime: (hour: number, minute: number) => void;
  setLanguage: (language: LanguagePreference) => void;
  /** The pantry explains swiping once, until the user dismisses the tip. */
  swipeHintSeen: boolean;
  dismissSwipeHint: () => void;
  /** The welcome screens show on first launch only. */
  onboardingDone: boolean;
  finishOnboarding: () => void;
  /** Shows the introduction again, from settings. */
  replayOnboarding: () => void;
  /** Not persisted. Bumped when notification permission changes so reminders are rebuilt. */
  remindersRevision: number;
  bumpReminders: () => void;
}

/** User preferences, persisted in the app's SQLite key-value store. */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      reminderDaysBefore: 2,
      reminderHour: REMINDER_HOUR,
      reminderMinute: 0,
      language: 'system',
      setReminderDaysBefore: (reminderDaysBefore) => set({ reminderDaysBefore }),
      setReminderTime: (reminderHour, reminderMinute) => set({ reminderHour, reminderMinute }),
      setLanguage: (language) => set({ language }),
      swipeHintSeen: false,
      dismissSwipeHint: () => set({ swipeHintSeen: true }),
      onboardingDone: false,
      finishOnboarding: () => set({ onboardingDone: true }),
      replayOnboarding: () => set({ onboardingDone: false }),
      remindersRevision: 0,
      bumpReminders: () => set((state) => ({ remindersRevision: state.remindersRevision + 1 })),
    }),
    {
      name: 'settings',
      version: 2,
      storage: createJSONStorage(() => Storage),
      partialize: ({
        reminderDaysBefore,
        reminderHour,
        reminderMinute,
        language,
        swipeHintSeen,
        onboardingDone,
      }) => ({ reminderDaysBefore, reminderHour, reminderMinute, language, swipeHintSeen, onboardingDone }),
      // People updating from version 1 already know the app: skip the welcome screens.
      migrate: (persisted, version) =>
        version < 2 ? { ...(persisted as object), onboardingDone: true } : (persisted as object),
    },
  ),
);

/** `true` once saved settings are loaded, so first-launch decisions do not flicker. */
export function useSettingsHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useSettingsStore.persist.onFinishHydration(onChange),
    () => useSettingsStore.persist.hasHydrated(),
  );
}
