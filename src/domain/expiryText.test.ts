import type { LocalDate } from './dates';
import { findExpiryDates, prefersMonthFirst } from './expiryText';

const today = '2026-12-08' as LocalDate;
const dates = (lines: string[], options?: Parameters<typeof findExpiryDates>[2]) =>
  findExpiryDates(lines, today, options).map((c) => c.date);

describe('findExpiryDates', () => {
  it.each([
    ['12.05.2027', '2027-05-12'],
    ['12.05.27', '2027-05-12'],
    ['12/05/2027', '2027-05-12'],
    ['12-05-27', '2027-05-12'],
    ['2027-05-12', '2027-05-12'],
    ['2027.05.12', '2027-05-12'],
    ['12 MAY 2027', '2027-05-12'],
    ['12MAI27', '2027-05-12'],
    ['15 Mart 2027', '2027-03-15'],
    ['3 Dez. 2027', '2027-12-03'],
    ['Şubat 2027', '2027-02-28'],
    ['05/2027', '2027-05-31'],
    ['FEB 2028', '2028-02-29'],
  ])('reads %s', (text, expected) => {
    expect(dates([text])[0]).toBe(expected);
  });

  it('reads the date after a keyword in each language', () => {
    expect(dates(['Best before: 01.03.2027'])[0]).toBe('2027-03-01');
    expect(dates(['Mindestens haltbar bis 01.03.2027'])[0]).toBe('2027-03-01');
    expect(dates(['SKT: 01.03.2027'])[0]).toBe('2027-03-01');
    expect(dates(['Son Kullanma Tarihi 01/03/2027'])[0]).toBe('2027-03-01');
  });

  it('marks month-only dates and keeps the text they came from', () => {
    expect(findExpiryDates(['EXP 05/2027'], today)).toEqual([
      { date: '2027-05-31', source: '05/2027', monthOnly: true },
    ]);
  });

  it('prefers the expiry date over the production date', () => {
    expect(dates(['PROD 10.11.2026 EXP 10.05.2027'])).toEqual(['2027-05-10']);
    expect(dates(['ÜT: 01.12.2026', 'SKT: 01.12.2027'])).toEqual(['2027-12-01']);
  });

  it('falls back to the later date when nothing says which is which', () => {
    expect(dates(['01.12.2026', '01.06.2027'])[0]).toBe('2027-06-01');
  });

  it('offers a production date only when nothing else was found', () => {
    expect(dates(['Hergestellt 02.12.2026'])).toEqual(['2026-12-02']);
  });

  it('offers both readings of an ambiguous numeric date, in the locale order', () => {
    expect(dates(['03/04/2027'])).toEqual(['2027-04-03', '2027-03-04']);
    expect(dates(['03/04/2027'], { monthFirst: true })).toEqual(['2027-03-04', '2027-04-03']);
    // Only one reading is a real date.
    expect(dates(['04/25/2027'])).toEqual(['2027-04-25']);
  });

  it('ignores prices, weights and codes unless an expiry keyword comes first', () => {
    expect(dates(['1,29 €', '10.30', 'Net 500 g', 'L 12 05 27'])).toEqual([]);
    expect(dates(['EXP 10.30'])).toEqual(['2030-10-31']);
    expect(dates(['MHD 12 05 27'])).toEqual(['2027-05-12']);
  });

  it('does not take words for month names', () => {
    expect(dates(['10 decaf pods'])).toEqual([]);
  });

  it('repairs O and l read in place of 0 and 1', () => {
    expect(dates(['EXP 1O.O5.2027'])[0]).toBe('2027-05-10');
    expect(dates(['EXP l2.05.2027'])[0]).toBe('2027-05-12');
  });

  it('drops dates too far in the past or future to be a best-before date', () => {
    expect(dates(['01.01.2020', '01.01.2045'])).toEqual([]);
  });

  it('fills in the year when only day and month name are printed', () => {
    expect(dates(['20 JAN'])).toEqual(['2027-01-20']);
    expect(dates(['20 DEC'])).toEqual(['2026-12-20']);
  });

  it('returns each date once and at most the limit', () => {
    expect(dates(['EXP 12.05.2027', '12.05.27', '2027-05-12'])).toEqual(['2027-05-12']);
    expect(dates(['01.01.2027 02.01.2027 03.01.2027 04.01.2027'], { limit: 2 })).toHaveLength(2);
  });
});

describe('prefersMonthFirst', () => {
  it('knows which locales write the month first', () => {
    expect(prefersMonthFirst('en-US')).toBe(true);
    expect(prefersMonthFirst('en-GB')).toBe(false);
    expect(prefersMonthFirst('de-DE')).toBe(false);
    expect(prefersMonthFirst('tr-TR')).toBe(false);
  });
});
