import { render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { migrate } from '@/db/migrations';
import { createPantryRepository } from '@/db/pantryRepository';
import { openInMemoryDatabase } from '@/db/testing/nodeSqlite';
import { addDays, type LocalDate } from '@/domain/dates';
import type { PantryItem, StorageLocation } from '@/domain/pantry';
import i18n, { initI18n } from '@/i18n';
import { useSettingsStore } from '@/state/settingsStore';

import { buildUseSoonModel, MAX_ROWS, rowsForHeight, USE_SOON_WIDGET } from './model';
import { renderUseSoon } from './render';
import { widgetTaskHandler } from './taskHandler';

const mockDb = openInMemoryDatabase();
const mockClose = jest.fn(async () => undefined);
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => Object.assign(mockDb, { closeAsync: mockClose })),
}));
jest.mock('@/data/database', () => ({
  DATABASE_NAME: 'shelfwise.db',
  initDatabase: (db: unknown) => jest.requireActual('@/db/migrations').migrate(db),
}));

const today = '2026-12-08' as LocalDate;
let nextId = 1;
const item = (name: string, daysLeft: number, location: StorageLocation = 'fridge'): PantryItem => ({
  id: nextId++,
  barcode: null,
  name,
  brand: null,
  imageUrl: null,
  quantity: 1,
  expiryDate: addDays(today, daysLeft),
  addedAt: today,
  location,
  priceCents: null,
  state: 'active',
  resolvedAt: null,
});

afterEach(() => {
  initI18n('en');
});

describe('rowsForHeight', () => {
  it('fits rows under the header and never shows fewer than one or more than the maximum', () => {
    expect(rowsForHeight(110)).toBe(1);
    expect(rowsForHeight(180)).toBe(3);
    expect(rowsForHeight(40)).toBe(1);
    expect(rowsForHeight(2000)).toBe(MAX_ROWS);
  });
});

describe('buildUseSoonModel', () => {
  it('lists the soonest expiry first and counts what needs attention', () => {
    const items = [
      item('Rice', 200, 'pantry'),
      item('Milk', 1),
      item('Yoghurt', -1),
      item('Peas', 90, 'freezer'),
    ];
    const model = buildUseSoonModel(items, today, i18n.t, 3);

    expect(model.title).toBe('Use soon');
    expect(model.summary).toBe('2 need attention');
    expect(model.rows.map((row) => [row.name, row.detail, row.status])).toEqual([
      ['Yoghurt', 'Expired yesterday', 'expired'],
      ['Milk', 'Expires tomorrow', 'soon'],
      ['Peas', 'Expires in 90 days', 'fresh'],
    ]);
    expect(model.more).toBe('+1 more');
    expect(model.label).toBe(
      'Use soon. 2 need attention. Yoghurt, Expired yesterday. Milk, Expires tomorrow. Peas, Expires in 90 days',
    );
  });

  it('says all is fresh and leaves out finished items', () => {
    const used = { ...item('Bread', 0), state: 'used' as const };
    const model = buildUseSoonModel([item('Rice', 200, 'pantry'), used], today, i18n.t, 3);
    expect(model.summary).toBe('All fresh');
    expect(model.rows.map((row) => row.name)).toEqual(['Rice']);
    expect(model.more).toBeNull();
  });

  it('invites adding food when the pantry is empty', () => {
    const model = buildUseSoonModel([], today, i18n.t, 3);
    expect(model.rows).toEqual([]);
    expect(model.empty).toEqual({ title: 'Your pantry is empty', body: 'Tap to add the first item.' });
  });

  it('follows the app language', () => {
    initI18n('de');
    const model = buildUseSoonModel([item('Milch', 1)], today, i18n.t, 3);
    expect(model.title).toBe('Bald verbrauchen');
    expect(model.summary).toBe('1 braucht Aufmerksamkeit');
  });
});

describe('renderUseSoon', () => {
  it('draws a light and a dark version whose rows open the item', async () => {
    const milk = item('Milk', 1);
    const widget = renderUseSoon([milk], i18n.t, { height: 180 }, today);
    expect(Object.keys(widget)).toEqual(['light', 'dark']);

    const { light } = widget as { light: ReactElement };
    await render(light);
    expect(screen.getByText('Use soon')).toBeOnTheScreen();
    expect(screen.getByText('1 needs attention')).toBeOnTheScreen();
    expect(screen.getByLabelText('Milk, Expires tomorrow')).toHaveProp('clickActionData', {
      uri: `shelfwise://item/${milk.id}`,
    });
  });

  it('opens the add screen from the empty state', async () => {
    const { dark } = renderUseSoon([], i18n.t, { height: 180 }, today) as { dark: ReactElement };
    await render(dark);
    expect(screen.getByText('Your pantry is empty')).toBeOnTheScreen();
    expect(screen.getByLabelText('Your pantry is empty. Tap to add the first item.')).toHaveProp(
      'clickActionData',
      {
        uri: 'shelfwise://add-item',
      },
    );
  });
});

describe('widgetTaskHandler', () => {
  beforeAll(async () => {
    await migrate(mockDb);
  });

  const props = (widgetAction: WidgetTaskHandlerProps['widgetAction'], widgetName = USE_SOON_WIDGET) =>
    ({
      widgetAction,
      widgetInfo: { widgetName, widgetId: 1, width: 300, height: 180, screenInfo: {} },
      renderWidget: jest.fn(),
    }) as unknown as WidgetTaskHandlerProps & { renderWidget: jest.Mock };

  it('reads the pantry in the saved language and closes its connection', async () => {
    await createPantryRepository(mockDb).add(
      {
        barcode: null,
        brand: null,
        imageUrl: null,
        quantity: 1,
        name: 'Milch',
        expiryDate: addDays(today, 400),
      },
      today,
    );
    useSettingsStore.getState().setLanguage('de');

    const added = props('WIDGET_ADDED');
    await widgetTaskHandler(added);

    expect(added.renderWidget).toHaveBeenCalledTimes(1);
    const { light } = added.renderWidget.mock.calls[0][0] as { light: ReactElement };
    await render(light);
    expect(screen.getByText('Bald verbrauchen')).toBeOnTheScreen();
    expect(screen.getByText('Milch')).toBeOnTheScreen();
    expect(mockClose).toHaveBeenCalled();
  });

  it('ignores clicks, deletions and other widgets', async () => {
    for (const call of [props('WIDGET_CLICK'), props('WIDGET_DELETED'), props('WIDGET_ADDED', 'Other')]) {
      await widgetTaskHandler(call);
      expect(call.renderWidget).not.toHaveBeenCalled();
    }
  });
});
