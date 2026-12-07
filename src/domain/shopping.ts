import type { LocalDate } from './dates';

/** Something to buy. Checked items are in the cart and wait to be put in the pantry. */
export interface ShoppingItem {
  id: number;
  name: string;
  barcode: string | null;
  brand: string | null;
  imageUrl: string | null;
  quantity: number;
  checked: boolean;
  addedAt: LocalDate;
}

export interface NewShoppingItem {
  name: string;
  barcode?: string | null;
  brand?: string | null;
  imageUrl?: string | null;
  quantity?: number;
}

/** Items still to buy first (oldest first), then those already in the cart. */
export function sortShoppingList(items: readonly ShoppingItem[]): ShoppingItem[] {
  return [...items].sort((a, b) => Number(a.checked) - Number(b.checked) || a.id - b.id);
}
