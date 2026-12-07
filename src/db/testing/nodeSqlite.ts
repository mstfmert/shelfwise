// Test helper only: runs the app's SQL on Node's built-in SQLite (Node 22.5+).
import { DatabaseSync } from 'node:sqlite';

import type { SqlDatabase, SqlValue } from '../sql';

export function openInMemoryDatabase(): SqlDatabase & { close(): void } {
  const db = new DatabaseSync(':memory:');
  return {
    async execAsync(source) {
      db.exec(source);
    },
    async runAsync(source, params: SqlValue[]) {
      const result = db.prepare(source).run(...params);
      return { lastInsertRowId: Number(result.lastInsertRowid), changes: Number(result.changes) };
    },
    async getAllAsync<T>(source: string, params: SqlValue[]) {
      return db.prepare(source).all(...params) as T[];
    },
    async getFirstAsync<T>(source: string, params: SqlValue[]) {
      return (db.prepare(source).get(...params) as T | undefined) ?? null;
    },
    close() {
      db.close();
    },
  };
}
