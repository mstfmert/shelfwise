import { openDatabaseAsync } from 'expo-sqlite';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { DATABASE_NAME, initDatabase } from '@/data/database';
import { createPantryRepository } from '@/db/pantryRepository';
import type { PantryItem } from '@/domain/pantry';
import i18n, { initI18n } from '@/i18n';
import { reportError } from '@/monitoring/sentry';
import { useSettingsStore } from '@/state/settingsStore';

import { USE_SOON_WIDGET } from './model';
import { renderUseSoon } from './render';

/**
 * Reads the pantry for the widget. Runs in a headless JS task, possibly while the app is
 * open, so it uses a connection of its own and closes it again.
 */
async function loadActiveItems(): Promise<PantryItem[]> {
  const db = await openDatabaseAsync(DATABASE_NAME, { useNewConnection: true });
  try {
    await initDatabase(db);
    return await createPantryRepository(db).listActive();
  } finally {
    await db.closeAsync();
  }
}

/** The app's language preference is in persisted settings, which a headless task has to load. */
async function loadTranslator() {
  await useSettingsStore.persist.rehydrate();
  initI18n(useSettingsStore.getState().language);
  return i18n.t;
}

/** Called by Android when the widget is added, resized or due for its periodic update. */
export async function widgetTaskHandler({ widgetInfo, widgetAction, renderWidget }: WidgetTaskHandlerProps) {
  if (widgetInfo.widgetName !== USE_SOON_WIDGET) return;
  if (widgetAction === 'WIDGET_DELETED' || widgetAction === 'WIDGET_CLICK') return;
  try {
    const [items, t] = await Promise.all([loadActiveItems(), loadTranslator()]);
    renderWidget(renderUseSoon(items, t, widgetInfo));
  } catch (error) {
    reportError(error, { area: 'widget' });
  }
}
