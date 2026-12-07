import type { LocalDate } from './dates';
import type { ItemState } from './pantry';
import { monthlyOutcomes, wasteRate } from './stats';

const item = (state: ItemState, resolvedAt: string | null, quantity = 1) => ({
  state,
  resolvedAt: resolvedAt as LocalDate | null,
  quantity,
});

describe('monthlyOutcomes', () => {
  it('returns the last N months, oldest first, across a year boundary', () => {
    const months = monthlyOutcomes([], '2026-02-15' as LocalDate, 4).map((m) => m.month);
    expect(months).toEqual(['2025-11', '2025-12', '2026-01', '2026-02']);
  });

  it('sums quantities of used and wasted items per month and ignores active or old ones', () => {
    const outcomes = monthlyOutcomes(
      [
        item('used', '2026-12-01', 2),
        item('wasted', '2026-12-03'),
        item('used', '2026-11-30'),
        item('active', null, 5),
        item('wasted', '2025-01-01'),
      ],
      '2026-12-07' as LocalDate,
      3,
    );
    expect(outcomes).toEqual([
      { month: '2026-10', used: 0, wasted: 0 },
      { month: '2026-11', used: 1, wasted: 0 },
      { month: '2026-12', used: 2, wasted: 1 },
    ]);
  });
});

describe('wasteRate', () => {
  it('is the wasted share of everything resolved', () => {
    expect(
      wasteRate([
        { month: '2026-11', used: 3, wasted: 1 },
        { month: '2026-12', used: 0, wasted: 0 },
      ]),
    ).toBe(0.25);
  });

  it('is null when nothing was resolved', () => {
    expect(wasteRate([{ month: '2026-12', used: 0, wasted: 0 }])).toBeNull();
  });
});
