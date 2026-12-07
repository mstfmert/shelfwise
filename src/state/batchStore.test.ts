import type { LocalDate } from '@/domain/dates';

import { useBatchStore } from './batchStore';

const today = '2026-12-07' as LocalDate;

beforeEach(() => useBatchStore.getState().clear());

describe('batch store', () => {
  it('adds drafts with a week-ahead date and merges the same barcode', () => {
    const { add } = useBatchStore.getState();
    add({ name: 'Cola', barcode: '5449000000996' }, today);
    add({ name: 'Cola', barcode: '5449000000996' }, today);
    add({ name: 'Bread' }, today);
    add({ name: 'Bread' }, today);
    const { drafts } = useBatchStore.getState();
    expect(drafts.map((d) => [d.name, d.quantity])).toEqual([
      ['Cola', 2],
      ['Bread', 1],
      ['Bread', 1],
    ]);
    expect(drafts[0]).toMatchObject({ expiryDate: '2026-12-14', location: 'fridge', shoppingItemId: null });
    expect(new Set(drafts.map((d) => d.key)).size).toBe(3);
  });

  it('updates, removes and replaces drafts', () => {
    const { add, replace } = useBatchStore.getState();
    add({ name: 'Milk' }, today);
    const [milk] = useBatchStore.getState().drafts;
    if (!milk) throw new Error('draft missing');
    useBatchStore.getState().update(milk.key, { location: 'freezer', quantity: 3 });
    expect(useBatchStore.getState().drafts[0]).toMatchObject({ location: 'freezer', quantity: 3 });
    useBatchStore.getState().remove(milk.key);
    expect(useBatchStore.getState().drafts).toEqual([]);

    replace([{ name: 'Eggs', shoppingItemId: 4 }], today);
    expect(useBatchStore.getState().drafts).toMatchObject([{ name: 'Eggs', shoppingItemId: 4 }]);
  });
});
