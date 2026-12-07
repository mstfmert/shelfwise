import { create } from 'zustand';

import type { ExpiryFilter } from '@/domain/expiry';
import type { LocationFilter } from '@/domain/search';

interface PantryFilterState {
  filter: ExpiryFilter;
  location: LocationFilter;
  setFilter: (filter: ExpiryFilter) => void;
  setLocation: (location: LocationFilter) => void;
  /** Opens the pantry showing exactly this subset (used by Today and Insights). */
  show: (filters: { filter?: ExpiryFilter; location?: LocationFilter }) => void;
}

/** Shared so other screens can open the pantry pre-filtered. */
export const usePantryFilterStore = create<PantryFilterState>()((set) => ({
  filter: 'all',
  location: 'all',
  setFilter: (filter) => set({ filter }),
  setLocation: (location) => set({ location }),
  show: ({ filter = 'all', location = 'all' }) => set({ filter, location }),
}));
