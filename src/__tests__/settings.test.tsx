import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Alert, AppState } from 'react-native';

import { createBackup } from '@/domain/backup';
import { toLocalDate } from '@/domain/dates';
import { createBackupRepository } from '@/db/backupRepository';
import { migrate } from '@/db/migrations';
import { createPantryRepository } from '@/db/pantryRepository';
import { createShoppingRepository } from '@/db/shoppingRepository';
import { openInMemoryDatabase } from '@/db/testing/nodeSqlite';
import { useSettingsStore } from '@/state/settingsStore';
import { useToastStore } from '@/state/toastStore';

import SettingsScreen from '@/app/(tabs)/settings';

const mockDb = openInMemoryDatabase();
const mockRepositories = {
  pantry: createPantryRepository(mockDb),
  shopping: createShoppingRepository(mockDb),
  backups: createBackupRepository(mockDb),
};
jest.mock('@/data/database', () => ({ useRepositories: () => mockRepositories }));
jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));
jest.mock('@/notifications/reminderScheduler', () => ({
  hasNotificationPermission: jest.fn(() => Promise.resolve(true)),
  requestNotificationPermission: jest.fn(() => Promise.resolve(true)),
  scheduleTestReminder: jest.fn(),
}));

const mockFiles: { picked: string | null; written: string | null } = { picked: null, written: null };
jest.mock('expo-file-system', () => {
  class MockFile {
    uri: string;
    exists = false;
    constructor(...parts: string[]) {
      this.uri = parts.join('/');
    }
    create() {}
    delete() {}
    async write(text: string) {
      mockFiles.written = text;
    }
    async text() {
      return mockFiles.picked ?? '';
    }
    static async pickFileAsync() {
      return mockFiles.picked === null
        ? { canceled: true, result: null }
        : { canceled: false, result: new MockFile('picked.json') };
    }
  }
  return { File: MockFile, Paths: { cache: 'cache' } };
});
const mockShare = jest.fn((_uri: string, _options?: object) => Promise.resolve());
jest.mock('expo-sharing', () => ({ shareAsync: (uri: string, options?: object) => mockShare(uri, options) }));

const { pantry, shopping } = mockRepositories;
const today = toLocalDate(new Date());

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeAll(async () => {
  // The restore dialog waits for the app to be in front, as it is after the file picker closes.
  Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true });
  await migrate(mockDb);
});

beforeEach(async () => {
  await mockDb.execAsync(
    'DELETE FROM pantry_items; DELETE FROM shopping_items; DELETE FROM sqlite_sequence;',
  );
  useToastStore.setState({ toast: null });
  useSettingsStore.setState({ reminderHour: 9, reminderMinute: 0, reminderDaysBefore: 2 });
  mockFiles.picked = null;
  mockFiles.written = null;
  jest.clearAllMocks();
});

describe('SettingsScreen', () => {
  it('shows the reminder time', async () => {
    useSettingsStore.setState({ reminderHour: 18, reminderMinute: 30 });
    await render(<SettingsScreen />, { wrapper });
    expect(screen.getByRole('button', { name: /^Reminder time, / })).toHaveTextContent(/6:30|18:30/);
  });

  it('exports everything as a shareable JSON file', async () => {
    await pantry.add(
      {
        barcode: null,
        brand: null,
        imageUrl: null,
        name: 'Rice',
        quantity: 1,
        expiryDate: today,
        location: 'pantry',
      },
      today,
    );
    await shopping.add({ name: 'Milk' }, today);
    await render(<SettingsScreen />, { wrapper });

    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Save backup' }));
    });

    await waitFor(() => expect(mockShare).toHaveBeenCalled());
    expect(mockShare.mock.calls[0]?.[0]).toMatch(/shelfwise-backup-\d{4}-\d{2}-\d{2}\.json$/);
    const backup = JSON.parse(mockFiles.written ?? '{}');
    expect(backup).toMatchObject({
      app: 'shelfwise',
      pantry: [expect.objectContaining({ name: 'Rice' })],
      shopping: [expect.objectContaining({ name: 'Milk' })],
      settings: { reminderDaysBefore: 2, reminderHour: 9, reminderMinute: 0 },
    });
  });

  it('refuses a file that is not a backup', async () => {
    mockFiles.picked = '{"hello": "world"}';
    const alert = jest.spyOn(Alert, 'alert');
    await render(<SettingsScreen />, { wrapper });

    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Restore' }));
    });

    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe('This file is not a Shelfwise backup.'),
    );
    expect(alert).not.toHaveBeenCalled();
  });

  it('replaces the data after confirmation', async () => {
    await shopping.add({ name: 'Old line' }, today);
    const backup = createBackup(
      [
        {
          id: 1,
          barcode: null,
          name: 'Pasta',
          brand: null,
          imageUrl: null,
          quantity: 2,
          expiryDate: today,
          addedAt: today,
          location: 'pantry',
          priceCents: 199,
          state: 'active',
          resolvedAt: null,
        },
      ],
      [],
      { reminderDaysBefore: 3, reminderHour: 20, reminderMinute: 15 },
      new Date(),
    );
    mockFiles.picked = JSON.stringify(backup);
    const alert = jest.spyOn(Alert, 'alert');
    await render(<SettingsScreen />, { wrapper });

    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Restore' }));
    });
    await waitFor(() => expect(alert).toHaveBeenCalled());
    const [title, body, buttons] = alert.mock.calls[0] ?? [];
    expect(title).toBe('Replace your data?');
    expect(body).toMatch(/1 pantry items and 0 shopping list items/);

    await act(async () => {
      buttons?.find((button) => button.text === 'Replace')?.onPress?.();
    });

    await waitFor(() => expect(useToastStore.getState().toast?.message).toBe('Backup restored'));
    expect(await pantry.listActive()).toEqual([expect.objectContaining({ name: 'Pasta', priceCents: 199 })]);
    expect(await shopping.list()).toEqual([]);
    expect(useSettingsStore.getState()).toMatchObject({
      reminderDaysBefore: 3,
      reminderHour: 20,
      reminderMinute: 15,
    });
  });
});
