import type { LocalDate } from '@/domain/dates';

import { migrate } from './migrations';
import { createShoppingRepository } from './shoppingRepository';
import { openInMemoryDatabase } from './testing/nodeSqlite';

const today = '2026-12-07' as LocalDate;

async function setup() {
  const db = openInMemoryDatabase();
  await migrate(db);
  return { db, shopping: createShoppingRepository(db) };
}

describe('shopping repository', () => {
  it('adds lines and merges the same product while it is still to buy', async () => {
    const { db, shopping } = await setup();
    const cola = await shopping.add({ name: 'Cola', barcode: '5449000000996', imageUrl: 'x.png' }, today);
    expect(cola.merged).toBe(false);
    await expect(
      shopping.add({ name: 'Coca-Cola', barcode: '5449000000996', quantity: 2 }, today),
    ).resolves.toEqual({ id: cola.id, merged: true });
    await shopping.add({ name: ' milk ' }, today);
    await expect(shopping.add({ name: 'MILK' }, today)).resolves.toMatchObject({ merged: true });

    expect(await shopping.list()).toMatchObject([
      { name: 'Cola', quantity: 3, imageUrl: 'x.png', checked: false, addedAt: today },
      { name: 'milk', quantity: 2 },
    ]);
    db.close();
  });

  it('puts checked lines last and starts a new line once the old one is in the cart', async () => {
    const { db, shopping } = await setup();
    const { id: bread } = await shopping.add({ name: 'Bread' }, today);
    await shopping.add({ name: 'Eggs' }, today);
    await expect(shopping.setChecked(bread, true)).resolves.toBe(true);
    expect((await shopping.list()).map((i) => [i.name, i.checked])).toEqual([
      ['Eggs', false],
      ['Bread', true],
    ]);
    await expect(shopping.add({ name: 'Bread' }, today)).resolves.toMatchObject({ merged: false });
    await expect(shopping.clearChecked()).resolves.toBe(1);
    expect((await shopping.list()).map((i) => i.name)).toEqual(['Eggs', 'Bread']);
    db.close();
  });

  it('changes quantity within limits, removes and restores a line', async () => {
    const { db, shopping } = await setup();
    const { id } = await shopping.add({ name: 'Apples' }, today);
    await shopping.setQuantity(id, 250);
    expect(await shopping.list()).toMatchObject([{ quantity: 99 }]);
    await shopping.setQuantity(id, 0);
    const [line] = await shopping.list();
    expect(line).toMatchObject({ quantity: 1 });

    await expect(shopping.remove(id)).resolves.toBe(true);
    expect(await shopping.list()).toEqual([]);
    if (!line) throw new Error('line missing');
    await shopping.restore(line);
    expect(await shopping.list()).toEqual([line]);
    db.close();
  });

  it('refuses an empty name', async () => {
    const { db, shopping } = await setup();
    await expect(shopping.add({ name: '   ' }, today)).rejects.toThrow();
    db.close();
  });
});
