import type { LocalDate } from './dates';

/** What happened to an item once it left the pantry. */
export type ItemOutcome = 'used' | 'wasted';
export type ItemState = 'active' | ItemOutcome;

/** Where an item is kept. */
export type StorageLocation = 'fridge' | 'freezer' | 'pantry';
export const STORAGE_LOCATIONS: readonly StorageLocation[] = ['fridge', 'freezer', 'pantry'];
export const DEFAULT_LOCATION: StorageLocation = 'fridge';

export interface PantryItem {
  id: number;
  barcode: string | null;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  quantity: number;
  expiryDate: LocalDate;
  addedAt: LocalDate;
  location: StorageLocation;
  /** What the whole item cost, in minor units (cents). `null` when not entered. */
  priceCents: number | null;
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
  /** Defaults to the fridge. */
  location?: StorageLocation;
  /** What the whole item cost, in minor units (cents). */
  priceCents?: number | null;
}

/** The fields a user can change on an item that is still in the pantry. */
export type PantryItemChanges = Pick<
  PantryItem,
  'name' | 'quantity' | 'expiryDate' | 'location' | 'priceCents'
>;

export const MAX_QUANTITY = 99;

export type NewItemError = 'nameRequired' | 'quantityInvalid';

export function validateNewItem(item: Pick<NewPantryItem, 'name' | 'quantity'>): NewItemError[] {
  const errors: NewItemError[] = [];
  if (item.name.trim().length === 0) errors.push('nameRequired');
  if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY) {
    errors.push('quantityInvalid');
  }
  return errors;
}

/**
 * How many pieces to take out of an item: at least one, at most what is left.
 * Taking everything resolves the item itself; less splits it (see the repository).
 */
export function clampConsumeAmount(amount: number, available: number): number {
  if (!Number.isFinite(amount)) return 1;
  return Math.min(Math.max(1, Math.round(amount)), Math.max(1, available));
}

/** Result of taking pieces out of an item, kept so the action can be undone. */
export type ConsumeResult =
  | { kind: 'all'; id: number }
  | {
      kind: 'partial';
      id: number;
      resolvedId: number;
      amount: number;
      /** The share of the price that went with the resolved part. */
      priceCents: number | null;
    };
