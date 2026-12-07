import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { addDays, toLocalDate } from '@/domain/dates';
import { migrate } from '@/db/migrations';
import { createPantryRepository } from '@/db/pantryRepository';
import { createProductCache } from '@/db/productCache';
import { openInMemoryDatabase } from '@/db/testing/nodeSqlite';
import { usePantryFilterStore } from '@/state/pantryFilterStore';
import { useToastStore } from '@/state/toastStore';
import { Snackbar } from '@/ui/components/Snackbar';

import PantryScreen from '@/app/(tabs)/pantry';

// The screen runs against real SQL (Node's SQLite) instead of the device database.
const mockDb = openInMemoryDatabase();
const mockRepositories = {
  pantry: createPantryRepository(mockDb),
  productCache: createProductCache(mockDb),
};
jest.mock('@/data/database', () => ({ useRepositories: () => mockRepositories }));
jest.mock('expo-router', () => ({ router: { navigate: jest.fn(), push: jest.fn() } }));

const { pantry } = mockRepositories;
const today = toLocalDate(new Date());

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: {
      // Infinity keeps TanStack Query from leaving garbage-collection timers running after a test.
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  return (
    <QueryClientProvider client={client}>
      {children}
      <Snackbar />
    </QueryClientProvider>
  );
}

beforeAll(async () => {
  await migrate(mockDb);
});

beforeEach(async () => {
  await mockDb.execAsync('DELETE FROM pantry_items');
  usePantryFilterStore.setState({ filter: 'all', location: 'all' });
  useToastStore.setState({ toast: null });
});

async function seed() {
  const base = { barcode: null, brand: null, imageUrl: null, quantity: 1 };
  await pantry.add({ ...base, name: 'Milk', expiryDate: addDays(today, 1) }, today);
  await pantry.add({ ...base, name: 'Rice', expiryDate: addDays(today, 200), location: 'pantry' }, today);
  await pantry.add({ ...base, name: 'Spinach', expiryDate: addDays(today, -2) }, today);
}

describe('PantryScreen', () => {
  it('invites the user to scan when the pantry is empty', async () => {
    await render(<PantryScreen />, { wrapper });
    expect(await screen.findByText('Your pantry is empty')).toBeOnTheScreen();
  });

  it('lists items soonest first and filters by expiry', async () => {
    await seed();
    await render(<PantryScreen />, { wrapper });

    expect(await screen.findByText('3 items')).toBeOnTheScreen();
    const names = screen.getAllByText(/^(Milk|Rice|Spinach)$/).map((node) => [node.props.children].flat()[0]);
    expect(names).toEqual(['Spinach', 'Milk', 'Rice']);

    await fireEvent.press(screen.getByRole('button', { name: 'Expiring soon (1)' }));
    expect(screen.getByText('Milk')).toBeOnTheScreen();
    expect(screen.queryByText('Rice')).toBeNull();
    expect(screen.getByRole('button', { name: 'Expiring soon (1)', selected: true })).toBeOnTheScreen();
  });

  it('searches by name and filters by place', async () => {
    await seed();
    await render(<PantryScreen />, { wrapper });
    expect(await screen.findByText('3 items')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByTestId('pantry-search'), 'RİCE');
    expect(screen.getByText('Rice')).toBeOnTheScreen();
    expect(screen.queryByText('Milk')).toBeNull();

    await fireEvent.changeText(screen.getByTestId('pantry-search'), 'bread');
    expect(screen.getByText('No matches')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('pantry-search-clear'));
    await fireEvent.press(screen.getByRole('tab', { name: 'Cupboard, 1' }));
    expect(screen.getByText('Rice')).toBeOnTheScreen();
    expect(screen.queryByText('Spinach')).toBeNull();
    expect(screen.getByRole('button', { name: 'All (1)', selected: true })).toBeOnTheScreen();
  });

  it('marks an item as used and can undo it', async () => {
    await seed();
    await render(<PantryScreen />, { wrapper });

    // Spinach is the soonest item; screen readers (and this test) use the row's custom action.
    const row = await screen.findByLabelText(/^Spinach, quantity 1/);
    await act(async () => {
      await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'markUsed' } });
    });
    await waitFor(() => expect(screen.getByText('Spinach marked as used')).toBeOnTheScreen());
    await waitFor(() => expect(screen.queryByText('Spinach')).toBeNull());
    expect(await pantry.listResolvedSince(addDays(today, -1))).toMatchObject([
      { name: 'Spinach', state: 'used' },
    ]);

    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    });
    expect(await screen.findByText('Spinach')).toBeOnTheScreen();
  });
});
