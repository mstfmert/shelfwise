import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';
import { requestWidgetUpdate } from 'react-native-android-widget';

import { useActiveItems } from '@/data/queries';
import { reportError } from '@/monitoring/sentry';

import { USE_SOON_WIDGET } from './model';
import { renderUseSoon } from './render';

/** Redraws home screen widgets whenever the pantry or the language changes. */
export function useWidgetSync(): void {
  const { data: items } = useActiveItems();
  const { t, i18n } = useTranslation();

  useEffect(() => {
    if (Platform.OS !== 'android' || !items) return;
    requestWidgetUpdate({
      widgetName: USE_SOON_WIDGET,
      renderWidget: (info) => renderUseSoon(items, t, info),
    }).catch((error: unknown) => reportError(error, { area: 'widget' }));
  }, [items, t, i18n.language]);
}
