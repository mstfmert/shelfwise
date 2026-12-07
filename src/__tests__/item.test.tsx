import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { addDays, toLocalDate } from '@/domain/dates';
import { migrate } from '@/db/migrations';
import { createPantryRepository } from '@/db/pantryRepository';
import { createProductCache } from '@/db/productCache';
import { openInMemoryDatabase } from '@/db/testing/nodeSqlite';
import { useToastStore } from '@/state/toastStore';
import { Snackbar } from '@/ui/components/Snackbar';

import ItemScreen from '@/app/item/[id]';

const mockDb = openInMemoryDatabase();
const mockRepositories = {
  pantry: createPantryRepository(mockDb),
  productCache: createProductCache(mockDb),
};
const mockParams = { id: '1' };
jest.mock('@/data/database', () => ({ useRepositories: () => mockRepositories }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => mockParams,
  Stack: { Screen: () => null },
}));

const { pantry } = mockRepositories;
const today = toLocalDate(new Date());

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 400, height: 800 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={client}>
        {children}
        <Snackbar />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

beforeAll(async () => {
  await migrate(mockDb);
});

beforeEach(async () => {
  await mockDb.execAsync(
    "DELETE FROM pantry_items; DELETE FROM sqlite_sequence WHERE name = 'pantry_items';",
  );
  useToastStore.setState({ toast: null });
  jest.clearAllMocks();
});

async function addYoghurts() {
  const id = await pantry.add(
    {
      barcode: null,
      brand: 'Dairy Co',
      imageUrl: null,
      name: 'Yoghurt',
      quantity: 6,
      expiryDate: addDays(today, 2),
      location: 'fridge',
    },
    today,
  );
  mockParams.id = String(id);
  return id;
}

describe('ItemScreen', () => {
  it('uses part of a multipack and keeps the rest', async () => {
    const id = await addYoghurts();
    await render(<ItemScreen />, { wrapper });

    expect(await screen.findByTestId('item-name')).toHaveTextContent('Yoghurt');
    expect(screen.getByText('Fridge')).toBeOnTheScreen();
    // Everything is selected at first; lower it to two.
    expect(screen.getByRole('button', { name: 'Used 6' })).toBeOnTheScreen();
    const stepper = screen.getByRole('adjustable', { name: 'How many?' });
    for (let i = 0; i < 4; i += 1) {
      await fireEvent(stepper, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    }
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Used 2' }));
    });

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(await pantry.getById(id)).toMatchObject({ quantity: 4, state: 'active' });
    expect(useToastStore.getState().toast?.message).toBe('2 × Yoghurt marked as used');
  });

  it('says so when the item is gone', async () => {
    mockParams.id = '999';
    await render(<ItemScreen />, { wrapper });
    expect(await screen.findByText('This item is no longer in your pantry.')).toBeOnTheScreen();
  });

  it('opens the edit form', async () => {
    const id = await addYoghurts();
    await render(<ItemScreen />, { wrapper });
    await fireEvent.press(await screen.findByRole('button', { name: 'Edit details' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/add-item', params: { id: String(id) } });
  });
});
