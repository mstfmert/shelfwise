import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useMemo, type ReactNode } from 'react';

import { migrate } from '@/db/migrations';
import { createBackupRepository } from '@/db/backupRepository';
import { createPantryRepository } from '@/db/pantryRepository';
import { createProductCache } from '@/db/productCache';
import { createShoppingRepository } from '@/db/shoppingRepository';

export const DATABASE_NAME = 'shelfwise.db';

/** WAL mode, foreign keys and migrations: run on every connection the app opens. */
export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await migrate(db);
}

export function DatabaseProvider({ children }: { children: ReactNode }) {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={initDatabase} useSuspense>
      {children}
    </SQLiteProvider>
  );
}

export function useRepositories() {
  const db = useSQLiteContext();
  return useMemo(
    () => ({
      pantry: createPantryRepository(db),
      productCache: createProductCache(db),
      shopping: createShoppingRepository(db),
      backups: createBackupRepository(db),
    }),
    [db],
  );
}
