import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useMemo, type ReactNode } from 'react';

import { migrate } from '@/db/migrations';
import { createPantryRepository } from '@/db/pantryRepository';
import { createProductCache } from '@/db/productCache';

export const DATABASE_NAME = 'shelfwise.db';

async function initDatabase(db: SQLiteDatabase): Promise<void> {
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
  return useMemo(() => ({ pantry: createPantryRepository(db), productCache: createProductCache(db) }), [db]);
}
