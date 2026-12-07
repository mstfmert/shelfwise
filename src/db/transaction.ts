import type { SqlDatabase } from './sql';

/** Runs `work` in one transaction: all of it is saved, or none of it. */
export async function inTransaction<T>(db: SqlDatabase, work: () => Promise<T>): Promise<T> {
  await db.execAsync('BEGIN');
  try {
    const result = await work();
    await db.execAsync('COMMIT');
    return result;
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}
