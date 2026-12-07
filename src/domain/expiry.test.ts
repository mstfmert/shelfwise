import type { LocalDate } from './dates';
import { countByStatus, filterByExpiry, getExpiryStatus, sortByExpiry } from './expiry';

const d = (value: string) => value as LocalDate;
const today = d('2026-12-07');

describe('getExpiryStatus', () => {
  it.each([
    ['2026-12-06', 'expired'],
    ['2026-12-07', 'soon'],
    ['2026-12-10', 'soon'],
    ['2026-12-11', 'fresh'],
  ] as const)('an item expiring on %s is %s', (expiry, status) => {
    expect(getExpiryStatus(d(expiry), today)).toBe(status);
  });

  it('uses a custom "soon" threshold', () => {
    expect(getExpiryStatus(d('2026-12-14'), today, 7)).toBe('soon');
  });
});

const items = [
  { id: 1, name: 'Milk', expiryDate: d('2026-12-09') },
  { id: 2, name: 'Apples', expiryDate: d('2026-12-20') },
  { id: 3, name: 'Bread', expiryDate: d('2026-12-05') },
  { id: 4, name: 'Butter', expiryDate: d('2026-12-09') },
];

describe('sortByExpiry', () => {
  it('puts the soonest expiry first and breaks ties by name', () => {
    expect(sortByExpiry(items).map((item) => item.name)).toEqual(['Bread', 'Butter', 'Milk', 'Apples']);
  });

  it('does not mutate its input', () => {
    const copy = [...items];
    sortByExpiry(items);
    expect(items).toEqual(copy);
  });
});

describe('filterByExpiry / countByStatus', () => {
  it('keeps only items of the chosen status', () => {
    expect(filterByExpiry(items, 'soon', today).map((item) => item.id)).toEqual([1, 4]);
    expect(filterByExpiry(items, 'expired', today).map((item) => item.id)).toEqual([3]);
    expect(filterByExpiry(items, 'all', today)).toHaveLength(4);
  });

  it('counts items per status', () => {
    expect(countByStatus(items, today)).toEqual({ expired: 1, soon: 2, fresh: 1 });
  });
});
