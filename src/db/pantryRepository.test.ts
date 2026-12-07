import type { Product } from '@/api/product';
import type { LocalDate } from '@/domain/dates';
import type { NewPantryItem } from '@/domain/pantry';

import { LATEST_SCHEMA_VERSION, MIGRATIONS, migrate } from './migrations';
import { createPantryRepository } from './pantryRepository';
import { createProductCache } from './productCache';
import { createShoppingRepository } from './shoppingRepository';
import { openInMemoryDatabase } from './testing/nodeSqlite';

const d = (value: string) => value as LocalDate;

function defined<T>(value: T | null): T {
  if (value === null) throw new Error('Expected a value');
  return value;
}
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
    expect(tables.map((t) => t.name)).toEqual(['pantry_items', 'product_cache', 'shopping_items']);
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

  it('keeps the storage location, defaulting to the fridge', async () => {
    const { db, pantry } = await setup();
    const fridgeId = await pantry.add(newItem(), today);
    const freezerId = await pantry.add(newItem({ location: 'freezer' }), today);
    expect(await pantry.getById(fridgeId)).toMatchObject({ location: 'fridge' });
    expect(await pantry.getById(freezerId)).toMatchObject({ location: 'freezer' });
    await expect(
      db.runAsync(`UPDATE pantry_items SET location = 'garage' WHERE id = ?`, [fridgeId]),
    ).rejects.toThrow();
    db.close();
  });

  it('updates active items only', async () => {
    const { db, pantry } = await setup();
    const id = await pantry.add(newItem(), today);
    const changes = {
      name: ' Cola Zero ',
      quantity: 4,
      expiryDate: d('2027-01-05'),
      location: 'pantry' as const,
      priceCents: 349,
    };

    await expect(pantry.update(id, changes)).resolves.toBe(true);
    expect(await pantry.getById(id)).toMatchObject({ ...changes, name: 'Cola Zero' });

    await pantry.resolve(id, 'used', today);
    await expect(pantry.update(id, { ...changes, quantity: 1 })).resolves.toBe(false);
    db.close();
  });

  it('splits off the used part of an item and undoes it', async () => {
    const { db, pantry } = await setup();
    const id = await pantry.add(newItem({ quantity: 6, location: 'fridge' }), today);

    const result = await pantry.consume(id, 2, 'used', today);
    expect(result).toMatchObject({ kind: 'partial', id, amount: 2 });
    expect(await pantry.getById(id)).toMatchObject({ quantity: 4, state: 'active' });
    expect(await pantry.listResolvedSince(today)).toMatchObject([
      { name: 'Cola', quantity: 2, state: 'used', location: 'fridge', resolvedAt: today },
    ]);

    await expect(pantry.undoConsume(defined(result))).resolves.toBe(true);
    expect(await pantry.getById(id)).toMatchObject({ quantity: 6, state: 'active' });
    expect(await pantry.listResolvedSince(today)).toEqual([]);
    // A second undo finds nothing to revert.
    await expect(pantry.undoConsume(defined(result))).resolves.toBe(false);
    expect(await pantry.getById(id)).toMatchObject({ quantity: 6 });
    db.close();
  });

  it('splits the price with the pieces, and puts it back on undo', async () => {
    const { db, pantry } = await setup();
    const id = await pantry.add(newItem({ quantity: 3, priceCents: 100 }), today);

    const result = defined(await pantry.consume(id, 1, 'wasted', today));
    expect(result).toMatchObject({ kind: 'partial', amount: 1, priceCents: 33 });
    expect(await pantry.getById(id)).toMatchObject({ quantity: 2, priceCents: 67 });
    expect(await pantry.listResolvedSince(today)).toMatchObject([{ quantity: 1, priceCents: 33 }]);

    await pantry.undoConsume(result);
    expect(await pantry.getById(id)).toMatchObject({ quantity: 3, priceCents: 100 });
    db.close();
  });

  it('keeps an unpriced item unpriced when it is split', async () => {
    const { db, pantry } = await setup();
    const id = await pantry.add(newItem({ quantity: 3 }), today);
    const result = defined(await pantry.consume(id, 2, 'used', today));
    expect(result).toMatchObject({ priceCents: null });
    expect(await pantry.getById(id)).toMatchObject({ quantity: 1, priceCents: null });
    await pantry.undoConsume(result);
    expect(await pantry.getById(id)).toMatchObject({ quantity: 3, priceCents: null });
    db.close();
  });

  it('stocks up in one go and takes bought lines off the shopping list', async () => {
    const { db, pantry } = await setup();
    const shopping = createShoppingRepository(db);
    const { id: milkLine } = await shopping.add({ name: 'Milk' }, today);
    await shopping.add({ name: 'Bread' }, today);

    const ids = await pantry.stockUp(
      [
        { ...newItem({ name: 'Milk', barcode: null }), shoppingItemId: milkLine },
        newItem({ name: 'Cheese', priceCents: 450 }),
      ],
      today,
    );
    expect(ids).toHaveLength(2);
    expect((await pantry.listActive()).map((i) => i.name).sort()).toEqual(['Cheese', 'Milk']);
    expect((await shopping.list()).map((i) => i.name)).toEqual(['Bread']);

    // A bad item rolls the whole batch back.
    await expect(
      pantry.stockUp([newItem({ name: 'Eggs' }), newItem({ name: ' ' })], today),
    ).rejects.toThrow();
    expect(await pantry.listActive()).toHaveLength(2);
    db.close();
  });

  it('resolves the whole item when everything is taken', async () => {
    const { db, pantry } = await setup();
    const id = await pantry.add(newItem({ quantity: 2 }), today);

    const result = await pantry.consume(id, 5, 'wasted', today);
    expect(result).toEqual({ kind: 'all', id });
    expect(await pantry.getById(id)).toMatchObject({ quantity: 2, state: 'wasted' });
    await expect(pantry.consume(id, 1, 'used', today)).resolves.toBeNull();

    await expect(pantry.undoConsume(defined(result))).resolves.toBe(true);
    expect(await pantry.getById(id)).toMatchObject({ state: 'active' });
    db.close();
  });
});

describe('schema upgrade', () => {
  it('moves items from version 1 into the fridge', async () => {
    const db = openInMemoryDatabase();
    await db.execAsync(`${MIGRATIONS[0]} PRAGMA user_version = 1;`);
    await db.runAsync(
      `INSERT INTO pantry_items (name, quantity, expiry_date, added_at) VALUES ('Milk', 1, '2026-12-09', ?)`,
      [today],
    );

    await expect(migrate(db)).resolves.toBe(LATEST_SCHEMA_VERSION);
    expect(await createPantryRepository(db).listActive()).toMatchObject([
      { name: 'Milk', location: 'fridge' },
    ]);
    db.close();
  });
});

describe('schema upgrade to version 3', () => {
  it('adds an empty price and the shopping list to a version 2 database', async () => {
    const db = openInMemoryDatabase();
    await db.execAsync(`${MIGRATIONS[0]} ${MIGRATIONS[1]} PRAGMA user_version = 2;`);
    await db.runAsync(
      `INSERT INTO pantry_items (name, quantity, expiry_date, added_at, location) VALUES ('Peas', 1, '2027-03-01', ?, 'freezer')`,
      [today],
    );
    await migrate(db);
    expect(await createPantryRepository(db).listActive()).toMatchObject([
      { name: 'Peas', location: 'freezer', priceCents: null },
    ]);
    await expect(db.runAsync(`UPDATE pantry_items SET price_cents = -1`, [])).rejects.toThrow();
    expect(await createShoppingRepository(db).list()).toEqual([]);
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
