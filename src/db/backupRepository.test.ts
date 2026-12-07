import { createBackup, parseBackup } from '@/domain/backup';
import type { LocalDate } from '@/domain/dates';

import { createBackupRepository } from './backupRepository';
import { migrate } from './migrations';
import { createPantryRepository } from './pantryRepository';
import { createShoppingRepository } from './shoppingRepository';
import { openInMemoryDatabase } from './testing/nodeSqlite';

const today = '2026-12-07' as LocalDate;
const settings = { reminderDaysBefore: 2, reminderHour: 9, reminderMinute: 0 };

async function setup() {
  const db = openInMemoryDatabase();
  await migrate(db);
  return {
    db,
    pantry: createPantryRepository(db),
    shopping: createShoppingRepository(db),
    backups: createBackupRepository(db),
  };
}

describe('backup repository', () => {
  it('restores exactly what was exported, resolved items included', async () => {
    const source = await setup();
    const milk = await source.pantry.add(
      {
        barcode: null,
        name: 'Milk',
        brand: null,
        imageUrl: null,
        quantity: 2,
        expiryDate: '2026-12-10' as LocalDate,
        priceCents: 198,
      },
      today,
    );
    await source.pantry.consume(milk, 1, 'wasted', today);
    const { id: bread } = await source.shopping.add({ name: 'Bread' }, today);
    await source.shopping.setChecked(bread, true);

    const exported = await source.backups.exportAll();
    const text = JSON.stringify(createBackup(exported.pantry, exported.shopping, settings, new Date()));
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error(parsed.error);

    const target = await setup();
    await target.pantry.add(
      { barcode: null, name: 'Old', brand: null, imageUrl: null, quantity: 1, expiryDate: today },
      today,
    );
    await target.backups.restoreAll(parsed.backup);

    const restored = await target.backups.exportAll();
    const strip = <T extends { id: number }>(items: T[]) => items.map(({ id: _id, ...rest }) => rest);
    expect(strip(restored.pantry)).toEqual(strip(exported.pantry));
    expect(strip(restored.shopping)).toEqual(strip(exported.shopping));
    expect(restored.pantry.map((i) => i.id)).toEqual([1, 2]);
    source.db.close();
    target.db.close();
  });

  it('leaves the data alone when a restore fails half-way', async () => {
    const { db, pantry, backups } = await setup();
    await pantry.add(
      { barcode: null, name: 'Keep me', brand: null, imageUrl: null, quantity: 1, expiryDate: today },
      today,
    );
    const broken = createBackup([], [], settings, new Date());
    broken.pantry.push({
      barcode: null,
      name: 'Bad',
      brand: null,
      imageUrl: null,
      quantity: 0, // the database refuses this
      expiryDate: today,
      addedAt: today,
      location: 'fridge',
      priceCents: null,
      state: 'active',
      resolvedAt: null,
    });
    await expect(backups.restoreAll(broken)).rejects.toThrow();
    expect((await pantry.listActive()).map((i) => i.name)).toEqual(['Keep me']);
    db.close();
  });
});
