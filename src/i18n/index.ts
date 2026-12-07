import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import de from './locales/de';
import en from './locales/en';
import tr from './locales/tr';

const i18n = createInstance();

export const SUPPORTED_LANGUAGES = ['en', 'de', 'tr'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];
export type LanguagePreference = Language | 'system';

export const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
  de: 'Deutsch',
  tr: 'Türkçe',
};

function isSupported(code: string | null | undefined): code is Language {
  return SUPPORTED_LANGUAGES.includes(code as Language);
}

/** First device language the app supports, else English. */
export function systemLanguage(): Language {
  for (const locale of getLocales()) {
    if (isSupported(locale.languageCode)) return locale.languageCode;
  }
  return 'en';
}

export function resolveLanguage(preference: LanguagePreference): Language {
  return preference === 'system' ? systemLanguage() : preference;
}

export function initI18n(preference: LanguagePreference = 'system') {
  if (i18n.isInitialized) {
    void i18n.changeLanguage(resolveLanguage(preference));
    return i18n;
  }
  void i18n.use(initReactI18next).init({
    resources: { en: { translation: en }, de: { translation: de }, tr: { translation: tr } },
    lng: resolveLanguage(preference),
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    returnNull: false,
  });
  return i18n;
}

export default i18n;
