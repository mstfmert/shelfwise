export type SqlValue = string | number | null;

/**
 * The part of `expo-sqlite`'s `SQLiteDatabase` the app uses. Keeping it this
 * small lets the repositories run against Node's built-in SQLite in tests,
 * so the real SQL is tested without a device.
 */
export interface SqlDatabase {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params: SqlValue[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(source: string, params: SqlValue[]): Promise<T[]>;
  getFirstAsync<T>(source: string, params: SqlValue[]): Promise<T | null>;
}
