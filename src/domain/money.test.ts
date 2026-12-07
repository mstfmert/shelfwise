import type { LocalDate } from './dates';
import { moneySince, parsePrice, priceToInput, splitPrice, startOfMonth } from './money';

const d = (value: string) => value as LocalDate;

describe('parsePrice', () => {
  it.each([
    ['2.49', 249],
    ['2,49', 249],
    ['2,5', 250],
    ['3', 300],
    ['€3', 300],
    ['1 299,00', 129900],
    ['1.299,00', 129900],
    ['1,299', 129900],
    ['.5', 50],
    ['0', 0],
  ])('reads %s as %d cents', (text, cents) => {
    expect(parsePrice(text)).toBe(cents);
  });

  it('treats an empty field as no price', () => {
    expect(parsePrice('')).toBeNull();
    expect(parsePrice('  ')).toBeNull();
  });

  it.each(['abc', '.', '100000', '1.2.3,456'])('refuses %s', (text) => {
    expect(parsePrice(text)).toBe('invalid');
  });
});

describe('priceToInput', () => {
  it('writes cents back with the given separator', () => {
    expect(priceToInput(249)).toBe('2.49');
    expect(priceToInput(5, ',')).toBe('0,05');
    expect(priceToInput(null)).toBe('');
  });
});

describe('splitPrice', () => {
  it('gives the resolved part its share, rounded', () => {
    expect(splitPrice(100, 1, 3)).toBe(33);
    expect(splitPrice(100, 2, 3)).toBe(67);
    expect(splitPrice(100, 3, 3)).toBe(100);
    expect(splitPrice(null, 1, 3)).toBeNull();
  });
});

describe('moneySince', () => {
  it('adds up used and wasted value since a day and counts unpriced items', () => {
    const items = [
      { state: 'used' as const, resolvedAt: d('2026-12-02'), priceCents: 300 },
      { state: 'wasted' as const, resolvedAt: d('2026-12-05'), priceCents: 120 },
      { state: 'wasted' as const, resolvedAt: d('2026-12-06'), priceCents: null },
      { state: 'wasted' as const, resolvedAt: d('2026-11-30'), priceCents: 999 },
      { state: 'active' as const, resolvedAt: null, priceCents: 50 },
    ];
    expect(moneySince(items, d('2026-12-01'))).toEqual({ usedCents: 300, wastedCents: 120, unpriced: 1 });
  });

  it('finds the first day of the month', () => {
    expect(startOfMonth(d('2026-12-07'))).toBe('2026-12-01');
  });
});
