import type { Product } from '@/api/product';
import type { LocalDate } from '@/domain/dates';
import type { NewPantryItem } from '@/domain/pantry';

import { LATEST_SCHEMA_VERSION, migrate } from './migrations';
import { createPantryRepository } from './pantryRepository';
import { createProductCache } from './productCache';
import { openInMemoryDatabase } from './testing/nodeSqlite';

const d = (value: string) => value as LocalDate;
const today = d('2026-12-07');

function newItem(overrides: Partial<NewPantryItem> = {}): NewPantryItem {
  return {
    barcode: '5449000000996',
    name: 'Cola',
    brand: 'Coca-Cola',
    imageUrl: null,
    quantity: 2,
    expiryDate: d('2026-12-20'),
    ...overrides,
  };
}

async function setup() {
  const db = openInMemoryDatabase();
  await migrate(db);
  return { db, pantry: createPantryRepository(db), cache: createProductCache(db) };
}

describe('migrate', () => {
  it('creates the schema once and is idempotent', async () => {
    const db = openInMemoryDatabase();
    await expect(migrate(db)).resolves.toBe(LATEST_SCHEMA_VERSION);
    await expect(migrate(db)).resolves.toBe(LATEST_SCHEMA_VERSION);
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
      [],
    );
    expect(tables.map((t) => t.name)).toEqual(['pantry_items', 'product_cache']);
    db.close();
  });

  it('refuses a database from a newer app version', async () => {
    const db = openInMemoryDatabase();
    await db.execAsync(`PRAGMA user_version = ${LATEST_SCHEMA_VERSION + 1}`);
    await expect(migrate(db)).rejects.toThrow(/newer than this app/);
    db.close();
  });
});

describe('pantry repository', () => {
  it('adds items and lists active ones by expiry', async () => {
    const { db, pantry } = await setup();
    await pantry.add(newItem({ name: 'Yoghurt', expiryDate: d('2026-12-09') }), today);
    const colaId = await pantry.add(newItem({ name: '  Cola ' }), today);

    const items = await pantry.listActive();
    expect(items.map((i) => i.name)).toEqual(['Yoghurt', 'Cola']);
    expect(await pantry.getById(colaId)).toMatchObject({
      name: 'Cola',
      quantity: 2,
      addedAt: today,
      state: 'active',
      resolvedAt: null,
    });
    db.close();
  });

  it('enforces quantity and name constraints in the database too', async () => {
    const { db, pantry } = await setup();
    await expect(pantry.add(newItem({ quantity: 0 }), today)).rejects.toThrow();
    await expect(pantry.add(newItem({ name: '   ' }), today)).rejects.toThrow();
    db.close();
  });

  it('resolves, reopens and removes items', async () => {
    const { db, pantry } = await setup();
    const id = await pantry.add(newItem(), today);

    await expect(pantry.resolve(id, 'wasted', today)).resolves.toBe(true);
    await expect(pantry.resolve(id, 'used', today)).resolves.toBe(false); // already resolved
    expect(await pantry.listActive()).toEqual([]);
    expect(await pantry.listResolvedSince(d('2026-12-01'))).toMatchObject([{ id, state: 'wasted' }]);
    expect(await pantry.listResolvedSince(d('2026-12-08'))).toEqual([]);

    await expect(pantry.reopen(id)).resolves.toBe(true);
    expect(await pantry.getById(id)).toMatchObject({ state: 'active', resolvedAt: null });

    await expect(pantry.remove(id)).resolves.toBe(true);
    expect(await pantry.getById(id)).toBeNull();
    db.close();
  });
});

describe('product cache', () => {
  const product: Product = {
    barcode: '5449000000996',
    names: { default: 'Cola' },
    brand: null,
    quantity: null,
    imageUrl: null,
    nutriScore: 'e',
    novaGroup: 4,
    allergens: [],
    additives: [],
    nutrients: {
      energyKcal: 42,
      fat: 0,
      saturatedFat: 0,
      carbohydrates: 10.6,
      sugars: 10.6,
      fiber: null,
      proteins: 0,
      salt: 0,
    },
    isBeverage: true,
  };

  it('stores and replaces the latest product answer', async () => {
    const { db, cache } = await setup();
    expect(await cache.get(product.barcode)).toBeNull();
    await cache.put(product, 1);
    await cache.put({ ...product, nutriScore: 'd' }, 2);
    expect(await cache.get(product.barcode)).toEqual({
      product: { ...product, nutriScore: 'd' },
      fetchedAt: 2,
    });
    db.close();
  });
});
