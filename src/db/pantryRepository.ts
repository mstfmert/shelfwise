import type { LocalDate } from '@/domain/dates';
import { splitPrice } from '@/domain/money';
import {
  DEFAULT_LOCATION,
  type ConsumeResult,
  type ItemOutcome,
  type ItemState,
  type NewPantryItem,
  type PantryItem,
  type PantryItemChanges,
  type StorageLocation,
} from '@/domain/pantry';

import type { SqlDatabase } from './sql';
import { inTransaction } from './transaction';

interface PantryRow {
  id: number;
  barcode: string | null;
  name: string;
  brand: string | null;
  image_url: string | null;
  quantity: number;
  expiry_date: string;
  added_at: string;
  location: StorageLocation;
  price_cents: number | null;
  state: ItemState;
  resolved_at: string | null;
}

/** An item to add in a batch; one taken from the shopping list names it. */
export type StockUpItem = NewPantryItem & { shoppingItemId?: number | null };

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
    location: row.location,
    priceCents: row.price_cents,
    state: row.state,
    resolvedAt: row.resolved_at as LocalDate | null,
  };
}

export function createPantryRepository(db: SqlDatabase) {
  const repository = {
    async listActive(): Promise<PantryItem[]> {
      const rows = await db.getAllAsync<PantryRow>(
        `SELECT * FROM pantry_items WHERE state = 'active' ORDER BY expiry_date, name, id`,
        [],
      );
      return rows.map(toItem);
    },

    /** Every item, resolved ones included, oldest first (for backups). */
    async listAll(): Promise<PantryItem[]> {
      const rows = await db.getAllAsync<PantryRow>('SELECT * FROM pantry_items ORDER BY id', []);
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
        `INSERT INTO pantry_items
           (barcode, name, brand, image_url, quantity, expiry_date, added_at, location, price_cents)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.barcode,
          item.name.trim(),
          item.brand,
          item.imageUrl,
          item.quantity,
          item.expiryDate,
          today,
          item.location ?? DEFAULT_LOCATION,
          item.priceCents ?? null,
        ],
      );
      return result.lastInsertRowId;
    },

    /** Changes an item that is still in the pantry. Returns `false` when it is not active. */
    async update(id: number, changes: PantryItemChanges): Promise<boolean> {
      const result = await db.runAsync(
        `UPDATE pantry_items SET name = ?, quantity = ?, expiry_date = ?, location = ?, price_cents = ?
         WHERE id = ? AND state = 'active'`,
        [changes.name.trim(), changes.quantity, changes.expiryDate, changes.location, changes.priceCents, id],
      );
      return result.changes === 1;
    },

    /** Marks an active item as used or wasted. Returns `false` when it was not active. */
    async resolve(id: number, outcome: ItemOutcome, today: LocalDate): Promise<boolean> {
      const result = await db.runAsync(
        `UPDATE pantry_items SET state = ?, resolved_at = ? WHERE id = ? AND state = 'active'`,
        [outcome, today, id],
      );
      return result.changes === 1;
    },

    /**
     * Takes `amount` pieces out of an active item. Taking all of them resolves
     * the item; taking fewer splits off a resolved copy with that quantity, so
     * statistics count exactly what was used or wasted. The price is split in
     * the same proportion. Returns `null` when the item is not active.
     */
    async consume(
      id: number,
      amount: number,
      outcome: ItemOutcome,
      today: LocalDate,
    ): Promise<ConsumeResult | null> {
      return inTransaction(db, async () => {
        const item = await repository.getById(id);
        if (!item || item.state !== 'active' || amount < 1) return null;
        if (amount >= item.quantity) {
          await repository.resolve(id, outcome, today);
          return { kind: 'all', id };
        }
        const priceCents = splitPrice(item.priceCents, amount, item.quantity);
        await db.runAsync(
          `UPDATE pantry_items SET quantity = quantity - ?, price_cents = price_cents - ? WHERE id = ?`,
          [amount, priceCents ?? 0, id],
        );
        const inserted = await db.runAsync(
          `INSERT INTO pantry_items
             (barcode, name, brand, image_url, quantity, expiry_date, added_at, location, price_cents,
              state, resolved_at)
           SELECT barcode, name, brand, image_url, ?, expiry_date, added_at, location, ?, ?, ?
           FROM pantry_items WHERE id = ?`,
          [amount, priceCents, outcome, today, id],
        );
        return { kind: 'partial', id, resolvedId: inserted.lastInsertRowId, amount, priceCents };
      });
    },

    /** Reverts a `consume`. */
    async undoConsume(result: ConsumeResult): Promise<boolean> {
      if (result.kind === 'all') return repository.reopen(result.id);
      return inTransaction(db, async () => {
        const removed = await db.runAsync(`DELETE FROM pantry_items WHERE id = ? AND state != 'active'`, [
          result.resolvedId,
        ]);
        if (removed.changes !== 1) return false;
        await db.runAsync(
          'UPDATE pantry_items SET quantity = quantity + ?, price_cents = price_cents + ? WHERE id = ?',
          [result.amount, result.priceCents ?? 0, result.id],
        );
        return true;
      });
    },

    /** Puts a resolved item back into the pantry (undo). */
    async reopen(id: number): Promise<boolean> {
      const result = await db.runAsync(
        `UPDATE pantry_items SET state = 'active', resolved_at = NULL WHERE id = ? AND state != 'active'`,
        [id],
      );
      return result.changes === 1;
    },

    /**
     * Adds several items at once, after shopping or a batch scan, and takes
     * those that came from the shopping list off it. Nothing is saved if one
     * insert fails. Returns the new ids in order.
     */
    async stockUp(items: readonly StockUpItem[], today: LocalDate): Promise<number[]> {
      return inTransaction(db, async () => {
        const ids: number[] = [];
        for (const { shoppingItemId, ...item } of items) {
          ids.push(await repository.add(item, today));
          if (shoppingItemId != null) {
            await db.runAsync('DELETE FROM shopping_items WHERE id = ?', [shoppingItemId]);
          }
        }
        return ids;
      });
    },

    async remove(id: number): Promise<boolean> {
      const result = await db.runAsync('DELETE FROM pantry_items WHERE id = ?', [id]);
      return result.changes === 1;
    },
  };
  return repository;
}

export type PantryRepository = ReturnType<typeof createPantryRepository>;
