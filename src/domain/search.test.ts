import { countByLocation, filterByLocation, foldForSearch, matchesSearch } from './search';

const item = (name: string, brand: string | null = null, barcode: string | null = null) => ({
  name,
  brand,
  barcode,
});

describe('foldForSearch', () => {
  it('drops accents and case, including Turkish dotted and dotless i', () => {
    expect(foldForSearch('  Crème Fraîche ')).toBe('creme fraiche');
    expect(foldForSearch('SÜT')).toBe('sut');
    expect(foldForSearch('Işık İnci')).toBe('isik inci');
  });
});

describe('matchesSearch', () => {
  it('matches every word against name, brand and barcode', () => {
    const nutella = item('Nutella', 'Ferrero', '3017624010701');
    expect(matchesSearch(nutella, '')).toBe(true);
    expect(matchesSearch(nutella, 'nut')).toBe(true);
    expect(matchesSearch(nutella, 'ferrero nutella')).toBe(true);
    expect(matchesSearch(nutella, '30176')).toBe(true);
    expect(matchesSearch(nutella, 'nutella milk')).toBe(false);
  });

  it('ignores accents in the query and the item', () => {
    expect(matchesSearch(item('Köy peyniri'), 'koy')).toBe(true);
    expect(matchesSearch(item('Kase yogurt'), 'KÂSE YOĞURT')).toBe(true);
  });
});

describe('locations', () => {
  const items = [
    { location: 'fridge' as const },
    { location: 'freezer' as const },
    { location: 'fridge' as const },
  ];

  it('filters and counts by storage location', () => {
    expect(filterByLocation(items, 'all')).toHaveLength(3);
    expect(filterByLocation(items, 'fridge')).toHaveLength(2);
    expect(filterByLocation(items, 'pantry')).toEqual([]);
    expect(countByLocation(items)).toEqual({ fridge: 2, freezer: 1, pantry: 0 });
  });
});
