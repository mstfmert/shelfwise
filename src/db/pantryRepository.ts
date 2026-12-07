import type { LocalDate } from '@/domain/dates';
import type { ItemOutcome, ItemState, NewPantryItem, PantryItem } from '@/domain/pantry';

import type { SqlDatabase } from './sql';

interface PantryRow {
  id: number;
  barcode: string | null;
  name: string;
  brand: string | null;
  image_url: string | null;
  quantity: number;
  expiry_date: string;
  added_at: string;
  state: ItemState;
  resolved_at: string | null;
}

function toItem(row: PantryRow): PantryItem {
  return {
    id: row.id,
    barcode: row.barcode,
    name: row.name,
    brand: row.brand,
    imageUrl: row.image_url,
    quantity: row.quantity,
    expiryDate: row.expiry_date as LocalDate,
    addedAt: row.added_at as LocalDate,
    state: row.state,
    resolvedAt: row.resolved_at as LocalDate | null,
  };
}

export function createPantryRepository(db: SqlDatabase) {
  return {
    async listActive(): Promise<PantryItem[]> {
      const rows = await db.getAllAsync<PantryRow>(
        `SELECT * FROM pantry_items WHERE state = 'active' ORDER BY expiry_date, name, id`,
        [],
      );
      return rows.map(toItem);
    },

    async getById(id: number): Promise<PantryItem | null> {
      const row = await db.getFirstAsync<PantryRow>('SELECT * FROM pantry_items WHERE id = ?', [id]);
      return row ? toItem(row) : null;
    },

    /** Items marked used or wasted on or after `since`, for statistics. */
    async listResolvedSince(since: LocalDate): Promise<PantryItem[]> {
      const rows = await db.getAllAsync<PantryRow>(
        `SELECT * FROM pantry_items WHERE state != 'active' AND resolved_at >= ? ORDER BY resolved_at`,
        [since],
      );
      return rows.map(toItem);
    },

    async add(item: NewPantryItem, today: LocalDate): Promise<number> {
      const result = await db.runAsync(
        `INSERT INTO pantry_items (barcode, name, brand, image_url, quantity, expiry_date, added_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [item.barcode, item.name.trim(), item.brand, item.imageUrl, item.quantity, item.expiryDate, today],
      );
      return result.lastInsertRowId;
    },

    /** Marks an active item as used or wasted. Returns `false` when it was not active. */
    async resolve(id: number, outcome: ItemOutcome, today: LocalDate): Promise<boolean> {
      const result = await db.runAsync(
        `UPDATE pantry_items SET state = ?, resolved_at = ? WHERE id = ? AND state = 'active'`,
        [outcome, today, id],
      );
      return result.changes === 1;
    },

    /** Puts a resolved item back into the pantry (undo). */
    async reopen(id: number): Promise<boolean> {
      const result = await db.runAsync(
        `UPDATE pantry_items SET state = 'active', resolved_at = NULL WHERE id = ? AND state != 'active'`,
        [id],
      );
      return result.changes === 1;
    },

    async remove(id: number): Promise<boolean> {
      const result = await db.runAsync('DELETE FROM pantry_items WHERE id = ?', [id]);
      return result.changes === 1;
    },
  };
}

export type PantryRepository = ReturnType<typeof createPantryRepository>;
