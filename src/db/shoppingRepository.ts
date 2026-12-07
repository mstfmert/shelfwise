import type { LocalDate } from '@/domain/dates';
import { MAX_QUANTITY } from '@/domain/pantry';
import { sortShoppingList, type NewShoppingItem, type ShoppingItem } from '@/domain/shopping';

import type { SqlDatabase } from './sql';

interface ShoppingRow {
  id: number;
  name: string;
  barcode: string | null;
  brand: string | null;
  image_url: string | null;
  quantity: number;
  checked: number;
  added_at: string;
}

function toItem(row: ShoppingRow): ShoppingItem {
  return {
    id: row.id,
    name: row.name,
    barcode: row.barcode,
    brand: row.brand,
    imageUrl: row.image_url,
    quantity: row.quantity,
    checked: row.checked === 1,
    addedAt: row.added_at as LocalDate,
  };
}

export function createShoppingRepository(db: SqlDatabase) {
  const repository = {
    async list(): Promise<ShoppingItem[]> {
      const rows = await db.getAllAsync<ShoppingRow>('SELECT * FROM shopping_items', []);
      return sortShoppingList(rows.map(toItem));
    },

    /**
     * Puts something on the list. When the same product (same barcode, or the
     * same name without one) is already waiting to be bought, its quantity
     * goes up instead of adding a second line. Returns the line's id.
     */
    async add(item: NewShoppingItem, today: LocalDate): Promise<{ id: number; merged: boolean }> {
      const name = item.name.trim();
      const quantity = item.quantity ?? 1;
      const existing = await db.getFirstAsync<{ id: number }>(
        item.barcode
          ? 'SELECT id FROM shopping_items WHERE checked = 0 AND barcode = ?'
          : 'SELECT id FROM shopping_items WHERE checked = 0 AND barcode IS NULL AND lower(name) = lower(?)',
        [item.barcode ?? name],
      );
      if (existing) {
        await db.runAsync('UPDATE shopping_items SET quantity = min(quantity + ?, ?) WHERE id = ?', [
          quantity,
          MAX_QUANTITY,
          existing.id,
        ]);
        return { id: existing.id, merged: true };
      }
      const result = await db.runAsync(
        `INSERT INTO shopping_items (name, barcode, brand, image_url, quantity, added_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [name, item.barcode ?? null, item.brand ?? null, item.imageUrl ?? null, quantity, today],
      );
      return { id: result.lastInsertRowId, merged: false };
    },

    async setChecked(id: number, checked: boolean): Promise<boolean> {
      const result = await db.runAsync('UPDATE shopping_items SET checked = ? WHERE id = ?', [
        checked ? 1 : 0,
        id,
      ]);
      return result.changes === 1;
    },

    async setQuantity(id: number, quantity: number): Promise<boolean> {
      const result = await db.runAsync('UPDATE shopping_items SET quantity = ? WHERE id = ?', [
        Math.min(Math.max(1, Math.round(quantity)), MAX_QUANTITY),
        id,
      ]);
      return result.changes === 1;
    },

    async remove(id: number): Promise<boolean> {
      const result = await db.runAsync('DELETE FROM shopping_items WHERE id = ?', [id]);
      return result.changes === 1;
    },

    /** Puts a removed line back (undo), with its id so it keeps its place. */
    async restore(item: ShoppingItem): Promise<void> {
      await db.runAsync(
        `INSERT OR REPLACE INTO shopping_items (id, name, barcode, brand, image_url, quantity, checked, added_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.name,
          item.barcode,
          item.brand,
          item.imageUrl,
          item.quantity,
          item.checked ? 1 : 0,
          item.addedAt,
        ],
      );
    },

    /** Removes everything in the cart. Returns how many lines went. */
    async clearChecked(): Promise<number> {
      const result = await db.runAsync('DELETE FROM shopping_items WHERE checked = 1', []);
      return result.changes;
    },
  };
  return repository;
}

export type ShoppingRepository = ReturnType<typeof createShoppingRepository>;
