import { create } from 'zustand';

import type { LocalDate } from '@/domain/dates';

interface DateScanState {
  /** The date the user picked on the date scanner, waiting for the item form to take it. */
  picked: LocalDate | null;
  pick: (date: LocalDate) => void;
  clear: () => void;
}

/** Hands the date read off a pack back to the item form that opened the scanner. */
export const useDateScanStore = create<DateScanState>()((set) => ({
  picked: null,
  pick: (picked) => set({ picked }),
  clear: () => set({ picked: null }),
}));
