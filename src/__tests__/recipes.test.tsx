import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { addDays, toLocalDate } from '@/domain/dates';
import { migrate } from '@/db/migrations';
import { createPantryRepository } from '@/db/pantryRepository';
import { createShoppingRepository } from '@/db/shoppingRepository';
import { openInMemoryDatabase } from '@/db/testing/nodeSqlite';
import { useToastStore } from '@/state/toastStore';

import RecipeScreen from '@/app/recipe/[id]';
import RecipesScreen from '@/app/recipes';

const mockDb = openInMemoryDatabase();
const mockRepositories = {
  pantry: createPantryRepository(mockDb),
  shopping: createShoppingRepository(mockDb),
};
jest.mock('@/data/database', () => ({ useRepositories: () => mockRepositories }));
const mockParams: { id: string } = { id: 'pancakes' };
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockParams,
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
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </SafeAreaProvider>
  );
}

async function stock(name: string, daysLeft: number) {
  await pantry.add(
    { barcode: null, brand: null, imageUrl: null, quantity: 1, name, expiryDate: addDays(today, daysLeft) },
    today,
  );
}

beforeAll(async () => {
  await migrate(mockDb);
});

beforeEach(async () => {
  await mockDb.execAsync('DELETE FROM pantry_items; DELETE FROM shopping_items;');
  useToastStore.setState({ toast: null });
  mockParams.id = 'pancakes';
  jest.clearAllMocks();
});

describe('RecipesScreen', () => {
  it('lists recipes for what is in the pantry, rescuing soon-expiring food first', async () => {
    await stock('Whole milk', 1);
    await stock('Eggs', 12);
    await render(<RecipesScreen />, { wrapper });

    const first = await screen.findByTestId('recipe-0');
    // Same score and coverage as pancakes, but quicker.
    expect(within(first).getByText('French toast')).toBeOnTheScreen();
    expect(within(first).getByText('Uses Eggs, Whole milk')).toBeOnTheScreen();

    await fireEvent.press(first);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/recipe/[id]', params: { id: 'french-toast' } });
  });

  it('explains how recipes appear when nothing matches', async () => {
    await stock('Nutella', 30);
    await render(<RecipesScreen />, { wrapper });
    expect(await screen.findByText('No recipes yet')).toBeOnTheScreen();
  });
});

describe('RecipeScreen', () => {
  it('shows what the pantry has, what is missing, and the steps', async () => {
    await stock('Vollmilch', 2);
    await render(<RecipeScreen />, { wrapper });

    expect(await screen.findByLabelText('milk: you have Vollmilch, Expires in 2 days')).toBeOnTheScreen();
    expect(screen.getByLabelText('eggs: not in your pantry')).toBeOnTheScreen();
    expect(screen.getByLabelText('butter: not in your pantry')).toBeOnTheScreen();
    expect(screen.getByText(/^Whisk 1 egg/)).toBeOnTheScreen();
  });

  it('puts the missing ingredients on the shopping list', async () => {
    await stock('Vollmilch', 2);
    await render(<RecipeScreen />, { wrapper });

    const button = await screen.findByRole('button', { name: 'Add 2 missing to the shopping list' });
    await act(async () => {
      await fireEvent.press(button);
    });

    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe('2 things added to your shopping list'),
    );
    expect((await shopping.list()).map((item) => item.name).sort()).toEqual(['butter', 'eggs']);
    expect(screen.getByRole('button', { name: 'On your shopping list' })).toBeDisabled();
  });

  it('says when everything is at hand', async () => {
    await stock('Milk', 5);
    await stock('Eggs', 5);
    await stock('Butter', 5);
    await render(<RecipeScreen />, { wrapper });
    expect(await screen.findByText('You have everything for this one')).toBeOnTheScreen();
  });

  it('copes with an unknown recipe', async () => {
    mockParams.id = 'nope';
    await render(<RecipeScreen />, { wrapper });
    expect(screen.getByText('This recipe was not found.')).toBeOnTheScreen();
  });
});
