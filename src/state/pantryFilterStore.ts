import { create } from 'zustand';

import type { ExpiryFilter } from '@/domain/expiry';

interface PantryFilterState {
  filter: ExpiryFilter;
  setFilter: (filter: ExpiryFilter) => void;
}

/** Shared so other screens (for example Insights) can open the pantry pre-filtered. */
export const usePantryFilterStore = create<PantryFilterState>()((set) => ({
  filter: 'all',
  setFilter: (filter) => set({ filter }),
}));
