import type { SqlDatabase } from './sql';

/**
 * Ordered schema migrations. The index + 1 is the schema version stored in
 * `PRAGMA user_version`. Never edit a shipped migration: append a new one.
 */
export const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE pantry_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    barcode TEXT,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    brand TEXT,
    image_url TEXT,
    quantity INTEGER NOT NULL CHECK (quantity >= 1),
    expiry_date TEXT NOT NULL,
    added_at TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'used', 'wasted')),
    resolved_at TEXT
  );
  CREATE INDEX idx_pantry_items_state_expiry ON pantry_items (state, expiry_date);
  CREATE INDEX idx_pantry_items_resolved_at ON pantry_items (resolved_at);

  CREATE TABLE product_cache (
    barcode TEXT PRIMARY KEY NOT NULL,
    json TEXT NOT NULL,
    fetched_at INTEGER NOT NULL
  );
  `,
  // 2: where an item is kept. Existing items are assumed to be in the fridge.
  `
  ALTER TABLE pantry_items ADD COLUMN location TEXT NOT NULL DEFAULT 'fridge'
    CHECK (location IN ('fridge', 'freezer', 'pantry'));
  `,
  // 3: what an item cost, and a shopping list.
  `
  ALTER TABLE pantry_items ADD COLUMN price_cents INTEGER
    CHECK (price_cents IS NULL OR price_cents >= 0);

  CREATE TABLE shopping_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    barcode TEXT,
    brand TEXT,
    image_url TEXT,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
    checked INTEGER NOT NULL DEFAULT 0 CHECK (checked IN (0, 1)),
    added_at TEXT NOT NULL
  );
  `,
];

export const LATEST_SCHEMA_VERSION = MIGRATIONS.length;

/** Brings the database to the latest schema. Each step runs in its own transaction. */
export async function migrate(db: SqlDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  let version = row?.user_version ?? 0;
  if (version > LATEST_SCHEMA_VERSION) {
    throw new Error(`Database schema ${version} is newer than this app (${LATEST_SCHEMA_VERSION})`);
  }
  while (version < LATEST_SCHEMA_VERSION) {
    const next = version + 1;
    await db.execAsync(`BEGIN; ${MIGRATIONS[version]} PRAGMA user_version = ${next}; COMMIT;`);
    version = next;
  }
  return version;
}
