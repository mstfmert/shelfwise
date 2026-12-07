import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { OffError } from '@/api/openFoodFacts';
import { addDays, toLocalDate, type LocalDate } from '@/domain/dates';
import type { ConsumeResult, ItemOutcome, NewPantryItem, PantryItemChanges } from '@/domain/pantry';

import { useRepositories } from './database';
import { loadProduct } from './productLoader';

export const queryKeys = {
  product: (barcode: string) => ['product', barcode] as const,
  pantry: ['pantry'] as const,
  activeItems: ['pantry', 'active'] as const,
  item: (id: number) => ['pantry', 'item', id] as const,
  resolvedItems: (since: LocalDate) => ['pantry', 'resolved', since] as const,
};

const MAX_PRODUCT_RETRIES = 2;

export function shouldRetryProduct(failureCount: number, error: unknown): boolean {
  return (
    error instanceof OffError &&
    error.isTransient &&
    error.kind !== 'rateLimited' &&
    failureCount < MAX_PRODUCT_RETRIES
  );
}

export function useProduct(barcode: string) {
  const { productCache } = useRepositories();
  return useQuery({
    queryKey: queryKeys.product(barcode),
    queryFn: ({ signal }) => loadProduct(barcode, { cache: productCache, signal }),
    retry: shouldRetryProduct,
    staleTime: 60 * 60 * 1000,
    // The loader decides itself what to do offline (use the saved copy).
    networkMode: 'always',
  });
}

export function useActiveItems() {
  const { pantry } = useRepositories();
  return useQuery({
    queryKey: queryKeys.activeItems,
    queryFn: () => pantry.listActive(),
    networkMode: 'always',
  });
}

/** Items resolved in roughly the last `months` months, for statistics. */
export function useResolvedItems(today: LocalDate, months = 6) {
  const { pantry } = useRepositories();
  const since = addDays(today, -months * 31);
  return useQuery({
    queryKey: queryKeys.resolvedItems(since),
    queryFn: () => pantry.listResolvedSince(since),
    networkMode: 'always',
  });
}

function usePantryMutation<TVariables, TResult>(mutationFn: (variables: TVariables) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    networkMode: 'always',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.pantry }),
  });
}

export function useAddItem() {
  const { pantry } = useRepositories();
  return usePantryMutation((item: NewPantryItem) => pantry.add(item, toLocalDate(new Date())));
}

export function useItem(id: number) {
  const { pantry } = useRepositories();
  return useQuery({
    queryKey: queryKeys.item(id),
    queryFn: () => pantry.getById(id),
    networkMode: 'always',
  });
}

export function useUpdateItem() {
  const { pantry } = useRepositories();
  return usePantryMutation(({ id, changes }: { id: number; changes: PantryItemChanges }) =>
    pantry.update(id, changes),
  );
}

/** Takes some or all pieces of an item out as used or wasted; the result undoes it. */
export function useConsumeItem() {
  const { pantry } = useRepositories();
  return usePantryMutation(({ id, amount, outcome }: { id: number; amount: number; outcome: ItemOutcome }) =>
    pantry.consume(id, amount, outcome, toLocalDate(new Date())),
  );
}

export function useUndoConsume() {
  const { pantry } = useRepositories();
  return usePantryMutation((result: ConsumeResult) => pantry.undoConsume(result));
}

export function useResolveItem() {
  const { pantry } = useRepositories();
  return usePantryMutation(({ id, outcome }: { id: number; outcome: ItemOutcome }) =>
    pantry.resolve(id, outcome, toLocalDate(new Date())),
  );
}

export function useReopenItem() {
  const { pantry } = useRepositories();
  return usePantryMutation((id: number) => pantry.reopen(id));
}

export function useRemoveItem() {
  const { pantry } = useRepositories();
  return usePantryMutation((id: number) => pantry.remove(id));
}
