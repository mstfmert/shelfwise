import type { TFunction } from 'i18next';
import type { WidgetInfo, WidgetRepresentation } from 'react-native-android-widget';

import { toLocalDate, type LocalDate } from '@/domain/dates';
import type { PantryItem } from '@/domain/pantry';
import { palettes } from '@/ui/theme';

import { buildUseSoonModel, rowsForHeight } from './model';
import { UseSoonWidget } from './UseSoonWidget';

/** The widget in both colour schemes; the launcher picks the one matching the system. */
export function renderUseSoon(
  items: readonly PantryItem[],
  t: TFunction,
  info: Pick<WidgetInfo, 'height'>,
  today: LocalDate = toLocalDate(new Date()),
): WidgetRepresentation {
  const model = buildUseSoonModel(items, today, t, rowsForHeight(info.height));
  return {
    light: <UseSoonWidget model={model} palette={palettes.light} />,
    dark: <UseSoonWidget model={model} palette={palettes.dark} />,
  };
}
