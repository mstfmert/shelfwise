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
import { usePantryFilterStore } from '@/state/pantryFilterStore';
import { useToastStore } from '@/state/toastStore';
import { Snackbar } from '@/ui/components/Snackbar';

import TodayScreen from '@/app/(tabs)/index';

const mockDb = openInMemoryDatabase();
const mockRepositories = {
  pantry: createPantryRepository(mockDb),
  productCache: createProductCache(mockDb),
  shopping: createShoppingRepository(mockDb),
};
jest.mock('@/data/database', () => ({ useRepositories: () => mockRepositories }));
jest.mock('expo-router', () => ({ router: { navigate: jest.fn(), push: jest.fn() } }));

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
  await mockDb.execAsync('DELETE FROM pantry_items; DELETE FROM shopping_items;');
  usePantryFilterStore.setState({ filter: 'all', location: 'all' });
  useToastStore.setState({ toast: null });
  jest.clearAllMocks();
});

async function seed() {
  const base = { barcode: null, brand: null, imageUrl: null, quantity: 1 };
  await pantry.add({ ...base, name: 'Milk', expiryDate: addDays(today, 1) }, today);
  await pantry.add({ ...base, name: 'Peas', expiryDate: addDays(today, 90), location: 'freezer' }, today);
  await pantry.add({ ...base, name: 'Spinach', expiryDate: addDays(today, -2) }, today);
  const used = await pantry.add({ ...base, name: 'Bread', expiryDate: today }, today);
  await pantry.resolve(used, 'used', today);
  const wasted = await pantry.add({ ...base, name: 'Cream', expiryDate: today, priceCents: 129 }, today);
  await pantry.resolve(wasted, 'wasted', today);
}

describe('TodayScreen', () => {
  it('invites the user to scan when nothing is tracked yet', async () => {
    await render(<TodayScreen />, { wrapper });
    expect(await screen.findByText('Start your pantry')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Scan a product' }));
    expect(router.navigate).toHaveBeenCalledWith('/scan');
  });

  it('summarises the pantry in one sentence for screen readers', async () => {
    await seed();
    await render(<TodayScreen />, { wrapper });
    expect(
      await screen.findByLabelText(
        '2 items need attention. 3 items in your pantry: 1 expired, 1 expiring soon, 1 fresh',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Fridge: 2 items')).toBeOnTheScreen();
    expect(screen.getByLabelText('Freezer: 1 items')).toBeOnTheScreen();
    await waitFor(() =>
      expect(screen.getByLabelText(/^This month: 1 used, 1 wasted. .*1.29 wasted$/)).toBeOnTheScreen(),
    );
  });

  it('lists what to use first and marks it used from the card', async () => {
    await seed();
    await render(<TodayScreen />, { wrapper });

    expect(await screen.findByLabelText('Spinach, Expired 2 days ago')).toBeOnTheScreen();
    expect(screen.getByLabelText('Milk, Expires tomorrow')).toBeOnTheScreen();
    expect(screen.queryByText('Peas')).toBeNull();

    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Mark Milk as used' }));
    });
    await waitFor(() => expect(screen.getByText('Milk marked as used')).toBeOnTheScreen());
    await waitFor(() => expect(screen.queryByLabelText('Milk, Expires tomorrow')).toBeNull());
  });

  it('suggests recipes for what is in the pantry and opens them', async () => {
    await seed();
    await render(<TodayScreen />, { wrapper });

    expect(await screen.findByText('Cook with what you have')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('today-recipe-0'));
    expect(router.push).toHaveBeenCalledWith(expect.objectContaining({ pathname: '/recipe/[id]' }));
    await fireEvent.press(screen.getByTestId('today-recipes-all'));
    expect(router.push).toHaveBeenCalledWith('/recipes');
  });

  it('shows the shopping list and opens it', async () => {
    await mockRepositories.shopping.add({ name: 'Butter' }, today);
    await mockRepositories.shopping.add({ name: 'Jam' }, today);
    await render(<TodayScreen />, { wrapper });

    const card = await screen.findByRole('button', { name: 'Shopping list, 2 things to buy' });
    expect(screen.getByText('Butter, Jam')).toBeOnTheScreen();
    await fireEvent.press(card);
    expect(router.push).toHaveBeenCalledWith('/shopping');
  });

  it('opens the pantry filtered by place', async () => {
    await seed();
    await render(<TodayScreen />, { wrapper });
    await fireEvent.press(await screen.findByLabelText('Freezer: 1 items'));
    expect(usePantryFilterStore.getState()).toMatchObject({ location: 'freezer', filter: 'all' });
    expect(router.navigate).toHaveBeenCalledWith('/pantry');
  });
});
