import {
  addDays,
  atLocalTime,
  daysBetween,
  monthKey,
  parseLocalDate,
  toLocalDate,
  type LocalDate,
} from './dates';

const d = (value: string) => value as LocalDate;

describe('parseLocalDate', () => {
  it.each(['2026-12-07', '2024-02-29', '2026-01-31'])('accepts the real day %s', (value) => {
    expect(parseLocalDate(value)).toBe(value);
  });

  it.each(['2026-02-29', '2026-13-01', '2026-04-31', '26-12-07', '2026-12-7', '', 'tomorrow'])(
    'rejects %p',
    (value) => {
      expect(parseLocalDate(value)).toBeNull();
    },
  );
});

describe('daysBetween', () => {
  it('counts calendar days in both directions', () => {
    expect(daysBetween(d('2026-12-07'), d('2026-12-10'))).toBe(3);
    expect(daysBetween(d('2026-12-10'), d('2026-12-07'))).toBe(-3);
    expect(daysBetween(d('2026-12-07'), d('2026-12-07'))).toBe(0);
  });

  it('crosses month, year and leap-day boundaries', () => {
    expect(daysBetween(d('2026-12-31'), d('2027-01-01'))).toBe(1);
    expect(daysBetween(d('2028-02-28'), d('2028-03-01'))).toBe(2);
  });

  it('is not affected by daylight saving changes', () => {
    // Clocks change in Europe on the last Sunday of March and October.
    expect(daysBetween(d('2026-03-28'), d('2026-03-30'))).toBe(2);
    expect(daysBetween(d('2026-10-24'), d('2026-10-26'))).toBe(2);
  });
});

describe('addDays', () => {
  it('moves across month ends in both directions', () => {
    expect(addDays(d('2026-01-30'), 3)).toBe('2026-02-02');
    expect(addDays(d('2026-03-01'), -1)).toBe('2026-02-28');
  });
});

describe('toLocalDate / atLocalTime / monthKey', () => {
  it('round-trips a local calendar day', () => {
    const date = atLocalTime(d('2026-07-04'), 9);
    expect(date.getHours()).toBe(9);
    expect(toLocalDate(date)).toBe('2026-07-04');
  });

  it('extracts the month', () => {
    expect(monthKey(d('2026-07-04'))).toBe('2026-07');
  });
});
