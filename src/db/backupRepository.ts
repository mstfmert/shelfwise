import type { Backup } from '@/domain/backup';
import type { PantryItem } from '@/domain/pantry';
import type { ShoppingItem } from '@/domain/shopping';

import { createPantryRepository } from './pantryRepository';
import { createShoppingRepository } from './shoppingRepository';
import type { SqlDatabase } from './sql';
import { inTransaction } from './transaction';

export function createBackupRepository(db: SqlDatabase) {
  return {
    /** Every pantry item, resolved ones included (they make the statistics), and the shopping list. */
    async exportAll(): Promise<{ pantry: PantryItem[]; shopping: ShoppingItem[] }> {
      const pantry = await createPantryRepository(db).listAll();
      const shopping = await createShoppingRepository(db).list();
      return { pantry, shopping };
    },

    /** Replaces all pantry and shopping data with the backup's, in one transaction. */
    async restoreAll(backup: Backup): Promise<void> {
      await inTransaction(db, async () => {
        await db.execAsync(
          `DELETE FROM pantry_items; DELETE FROM shopping_items;
           DELETE FROM sqlite_sequence WHERE name IN ('pantry_items', 'shopping_items');`,
        );
        for (const item of backup.pantry) {
          await db.runAsync(
            `INSERT INTO pantry_items
               (barcode, name, brand, image_url, quantity, expiry_date, added_at, location, price_cents,
                state, resolved_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              item.barcode,
              item.name.trim(),
              item.brand,
              item.imageUrl,
              item.quantity,
              item.expiryDate,
              item.addedAt,
              item.location,
              item.priceCents,
              item.state,
              item.state === 'active' ? null : item.resolvedAt,
            ],
          );
        }
        for (const item of backup.shopping) {
          await db.runAsync(
            `INSERT INTO shopping_items (name, barcode, brand, image_url, quantity, checked, added_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              item.name.trim(),
              item.barcode,
              item.brand,
              item.imageUrl,
              item.quantity,
              item.checked ? 1 : 0,
              item.addedAt,
            ],
          );
        }
      });
    },
  };
}
