import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { addDays, toLocalDate } from '@/domain/dates';
import { migrate } from '@/db/migrations';
import { createPantryRepository } from '@/db/pantryRepository';
import { createProductCache } from '@/db/productCache';
import { createShoppingRepository } from '@/db/shoppingRepository';
import { openInMemoryDatabase } from '@/db/testing/nodeSqlite';
import { useToastStore } from '@/state/toastStore';
import { Snackbar } from '@/ui/components/Snackbar';

import ItemScreen from '@/app/item/[id]';

const mockDb = openInMemoryDatabase();
const mockRepositories = {
  pantry: createPantryRepository(mockDb),
  productCache: createProductCache(mockDb),
  shopping: createShoppingRepository(mockDb),
};
const mockParams = { id: '1' };
jest.mock('@/data/database', () => ({ useRepositories: () => mockRepositories }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => mockParams,
  Stack: { Screen: () => null },
}));

const { pantry, shopping } = mockRepositories;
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
    'DELETE FROM pantry_items; DELETE FROM shopping_items; DELETE FROM sqlite_sequence;',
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
      priceCents: 249,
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

  it('shows the price and puts the item on the shopping list', async () => {
    await addYoghurts();
    await render(<ItemScreen />, { wrapper });

    expect(await screen.findByTestId('item-price')).toHaveTextContent(/2.49/);
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Add to shopping list' }));
    });
    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe('Yoghurt added to your shopping list'),
    );
    expect(await shopping.list()).toEqual([
      expect.objectContaining({ name: 'Yoghurt', brand: 'Dairy Co', quantity: 1, checked: false }),
    ]);

    // A second tap raises the quantity instead of adding a duplicate line.
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Add to shopping list' }));
    });
    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe(
        'Yoghurt was already on the list. Quantity raised.',
      ),
    );
    expect(await shopping.list()).toEqual([expect.objectContaining({ quantity: 2 })]);
  });

  it('opens the edit form', async () => {
    const id = await addYoghurts();
    await render(<ItemScreen />, { wrapper });
    await fireEvent.press(await screen.findByRole('button', { name: 'Edit details' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/add-item', params: { id: String(id) } });
  });
});
