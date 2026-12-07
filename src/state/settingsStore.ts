import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { LanguagePreference } from '@/i18n';

export const REMINDER_DAY_OPTIONS = [1, 2, 3, 5, 7] as const;

interface SettingsState {
  reminderDaysBefore: number;
  language: LanguagePreference;
  setReminderDaysBefore: (days: number) => void;
  setLanguage: (language: LanguagePreference) => void;
  /** The pantry explains swiping once, until the user dismisses the tip. */
  swipeHintSeen: boolean;
  dismissSwipeHint: () => void;
  /** Not persisted. Bumped when notification permission changes so reminders are rebuilt. */
  remindersRevision: number;
  bumpReminders: () => void;
}

/** User preferences, persisted in the app's SQLite key-value store. */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      reminderDaysBefore: 2,
      language: 'system',
      setReminderDaysBefore: (reminderDaysBefore) => set({ reminderDaysBefore }),
      setLanguage: (language) => set({ language }),
      swipeHintSeen: false,
      dismissSwipeHint: () => set({ swipeHintSeen: true }),
      remindersRevision: 0,
      bumpReminders: () => set((state) => ({ remindersRevision: state.remindersRevision + 1 })),
    }),
    {
      name: 'settings',
      version: 1,
      storage: createJSONStorage(() => Storage),
      partialize: ({ reminderDaysBefore, language, swipeHintSeen }) => ({
        reminderDaysBefore,
        language,
        swipeHintSeen,
      }),
    },
  ),
);
