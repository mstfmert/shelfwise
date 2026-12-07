import { create } from 'zustand';

import { addDays, type LocalDate } from '@/domain/dates';
import { DEFAULT_LOCATION, MAX_QUANTITY, type StorageLocation } from '@/domain/pantry';

/** One product waiting in a batch, before it goes into the pantry. */
export interface BatchDraft {
  key: string;
  barcode: string | null;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  quantity: number;
  expiryDate: LocalDate;
  location: StorageLocation;
  /** Set when the draft came from the shopping list, so the line goes once it is stocked. */
  shoppingItemId: number | null;
}

export type NewBatchDraft = Partial<Omit<BatchDraft, 'key' | 'name'>> & { name: string };

/** Best before a week from today, unless the user picks otherwise. */
export const DEFAULT_BATCH_DAYS = 7;

interface BatchState {
  drafts: BatchDraft[];
  /** Adds a product; scanning the same barcode again raises its quantity. */
  add: (draft: NewBatchDraft, today: LocalDate) => void;
  update: (key: string, changes: Partial<Omit<BatchDraft, 'key'>>) => void;
  remove: (key: string) => void;
  /** Starts over with these drafts (used when the shopping list is put away). */
  replace: (drafts: NewBatchDraft[], today: LocalDate) => void;
  clear: () => void;
}

let counter = 0;

function makeDraft(draft: NewBatchDraft, today: LocalDate): BatchDraft {
  counter += 1;
  return {
    key: `draft-${counter}`,
    barcode: null,
    brand: null,
    imageUrl: null,
    quantity: 1,
    expiryDate: addDays(today, DEFAULT_BATCH_DAYS),
    location: DEFAULT_LOCATION,
    shoppingItemId: null,
    ...draft,
  };
}

/** Products collected by a batch scan or taken from the shopping list. Kept in memory only. */
export const useBatchStore = create<BatchState>()((set) => ({
  drafts: [],
  add: (draft, today) =>
    set((state) => {
      const same = draft.barcode ? state.drafts.find((d) => d.barcode === draft.barcode) : undefined;
      if (same) {
        return {
          drafts: state.drafts.map((d) =>
            d === same ? { ...d, quantity: Math.min(d.quantity + (draft.quantity ?? 1), MAX_QUANTITY) } : d,
          ),
        };
      }
      return { drafts: [...state.drafts, makeDraft(draft, today)] };
    }),
  update: (key, changes) =>
    set((state) => ({ drafts: state.drafts.map((d) => (d.key === key ? { ...d, ...changes } : d)) })),
  remove: (key) => set((state) => ({ drafts: state.drafts.filter((d) => d.key !== key) })),
  replace: (drafts, today) => set({ drafts: drafts.map((d) => makeDraft(d, today)) }),
  clear: () => set({ drafts: [] }),
}));
