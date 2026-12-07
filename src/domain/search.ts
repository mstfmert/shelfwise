import type { PantryItem, StorageLocation } from './pantry';

/**
 * Lower case without accents, so "creme" finds "Crème" and "sut" finds "Süt".
 * The Turkish dotless ı and dotted İ fold to a plain i as well.
 */
export function foldForSearch(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[ıİ]/g, 'i').toLowerCase().trim();
}

/** Every word of the query must appear in the name, brand or barcode. */
export function matchesSearch(item: Pick<PantryItem, 'name' | 'brand' | 'barcode'>, query: string): boolean {
  const words = foldForSearch(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = foldForSearch([item.name, item.brand ?? '', item.barcode ?? ''].join(' '));
  return words.every((word) => haystack.includes(word));
}

export type LocationFilter = 'all' | StorageLocation;

export function filterByLocation<T extends Pick<PantryItem, 'location'>>(
  items: readonly T[],
  location: LocationFilter,
): T[] {
  return location === 'all' ? [...items] : items.filter((item) => item.location === location);
}

export function countByLocation(
  items: readonly Pick<PantryItem, 'location'>[],
): Record<StorageLocation, number> {
  const counts: Record<StorageLocation, number> = { fridge: 0, freezer: 0, pantry: 0 };
  for (const item of items) counts[item.location] += 1;
  return counts;
}
