import type { LocalDate } from './dates';

/** What happened to an item once it left the pantry. */
export type ItemOutcome = 'used' | 'wasted';
export type ItemState = 'active' | ItemOutcome;

export interface PantryItem {
  id: number;
  barcode: string | null;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  quantity: number;
  expiryDate: LocalDate;
  addedAt: LocalDate;
  state: ItemState;
  /** Day the item was marked used or wasted. `null` while active. */
  resolvedAt: LocalDate | null;
}

export interface NewPantryItem {
  barcode: string | null;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  quantity: number;
  expiryDate: LocalDate;
}

export const MAX_QUANTITY = 99;

export type NewItemError = 'nameRequired' | 'quantityInvalid';

export function validateNewItem(item: NewPantryItem): NewItemError[] {
  const errors: NewItemError[] = [];
  if (item.name.trim().length === 0) errors.push('nameRequired');
  if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY) {
    errors.push('quantityInvalid');
  }
  return errors;
}
