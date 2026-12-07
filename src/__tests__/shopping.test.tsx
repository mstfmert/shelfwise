import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { toLocalDate } from '@/domain/dates';
import { migrate } from '@/db/migrations';
import { createPantryRepository } from '@/db/pantryRepository';
import { createProductCache } from '@/db/productCache';
import { createShoppingRepository } from '@/db/shoppingRepository';
import { openInMemoryDatabase } from '@/db/testing/nodeSqlite';
import { useBatchStore } from '@/state/batchStore';
import { useToastStore } from '@/state/toastStore';
import { Snackbar } from '@/ui/components/Snackbar';

import BatchScreen from '@/app/batch';
import ShoppingScreen from '@/app/shopping';

const mockDb = openInMemoryDatabase();
const mockRepositories = {
  pantry: createPantryRepository(mockDb),
  productCache: createProductCache(mockDb),
  shopping: createShoppingRepository(mockDb),
};
jest.mock('@/data/database', () => ({ useRepositories: () => mockRepositories }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), navigate: jest.fn(), dismissAll: jest.fn() },
}));
jest.mock('@/notifications/reminderScheduler', () => ({
  requestNotificationPermission: jest.fn(() => Promise.resolve(false)),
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
  useBatchStore.getState().clear();
  jest.clearAllMocks();
});

describe('ShoppingScreen', () => {
  it('starts empty and adds a typed item', async () => {
    await render(<ShoppingScreen />, { wrapper });
    expect(await screen.findByText('Your list is empty')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('New item for the shopping list'), '  Oat milk ');
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Add to list' }));
    });

    expect(await screen.findByRole('checkbox', { name: 'Oat milk' })).toBeOnTheScreen();
    expect(screen.getByText('To buy · 1')).toBeOnTheScreen();
    expect(screen.getByLabelText('New item for the shopping list').props.value).toBe('');
  });

  it('moves checked items to the cart and hands them to the batch screen', async () => {
    const { id: milk } = await shopping.add({ name: 'Milk', quantity: 2 }, today);
    await shopping.add({ name: 'Bread' }, today);
    await render(<ShoppingScreen />, { wrapper });

    await act(async () => {
      await fireEvent.press(await screen.findByRole('checkbox', { name: 'Milk, × 2' }));
    });
    expect(await screen.findByText('In cart · 1')).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Milk, × 2' })).toBeChecked();

    await fireEvent.press(screen.getByRole('button', { name: 'Put away 1 item' }));
    expect(router.push).toHaveBeenCalledWith('/batch');
    expect(useBatchStore.getState().drafts).toEqual([
      expect.objectContaining({ name: 'Milk', quantity: 2, shoppingItemId: milk }),
    ]);
  });

  it('removes an item with undo', async () => {
    const { id } = await shopping.add({ name: 'Eggs' }, today);
    await render(<ShoppingScreen />, { wrapper });

    await act(async () => {
      await fireEvent.press(await screen.findByRole('button', { name: 'Remove Eggs' }));
    });
    await waitFor(() => expect(useToastStore.getState().toast?.message).toBe('Eggs removed from the list'));
    expect(await shopping.list()).toEqual([]);

    await act(async () => {
      useToastStore.getState().toast?.onAction?.();
    });
    await waitFor(async () => expect(await shopping.list()).toEqual([expect.objectContaining({ id })]));
  });
});

describe('BatchScreen', () => {
  it('asks for missing names before adding', async () => {
    useBatchStore.getState().add({ barcode: '5449000000996', name: '' }, today);
    await render(<BatchScreen />, { wrapper });

    await fireEvent.press(screen.getByRole('button', { name: 'Add 1 item' }));
    expect(useToastStore.getState().toast?.message).toBe('Give every item a name first');
    expect(screen.getByText('Enter a name')).toBeOnTheScreen();
    expect(await pantry.listActive()).toEqual([]);
  });

  it('adds every draft to the pantry and clears bought shopping lines', async () => {
    const { id } = await shopping.add({ name: 'Milk' }, today);
    await shopping.setChecked(id, true);
    useBatchStore.getState().replace([{ name: 'Milk', shoppingItemId: id }], today);
    useBatchStore.getState().add({ barcode: '5449000000996', name: '' }, today);
    await render(<BatchScreen />, { wrapper });

    await fireEvent.changeText(screen.getByLabelText('Name of item 2'), 'Cola');
    await fireEvent.press(within(screen.getByTestId('batch-draft-1')).getByRole('tab', { name: 'Freezer' }));
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Add 2 items' }));
    });

    await waitFor(() => expect(router.navigate).toHaveBeenCalledWith('/pantry'));
    expect(useToastStore.getState().toast?.message).toBe('2 items added to your pantry');
    const items = await pantry.listActive();
    expect(items.map((item) => [item.name, item.location]).sort()).toEqual([
      ['Cola', 'freezer'],
      ['Milk', 'fridge'],
    ]);
    expect(await shopping.list()).toEqual([]);
    expect(useBatchStore.getState().drafts).toEqual([]);
  });

  it('explains how to fill an empty batch', async () => {
    await render(<BatchScreen />, { wrapper });
    expect(screen.getByText('Nothing to add')).toBeOnTheScreen();
  });
});
