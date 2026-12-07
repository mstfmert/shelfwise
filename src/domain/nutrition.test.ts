import { nutrientLevel } from './nutrition';

describe('nutrientLevel', () => {
  it('uses food thresholds', () => {
    expect(nutrientLevel('sugars', 5, false)).toBe('low');
    expect(nutrientLevel('sugars', 10, false)).toBe('moderate');
    expect(nutrientLevel('sugars', 56.3, false)).toBe('high');
    expect(nutrientLevel('salt', 1.5, false)).toBe('moderate');
    expect(nutrientLevel('salt', 1.51, false)).toBe('high');
  });

  it('halves the thresholds for drinks', () => {
    expect(nutrientLevel('sugars', 10.6, false)).toBe('moderate');
    expect(nutrientLevel('sugars', 2.5, true)).toBe('low');
    expect(nutrientLevel('sugars', 11.3, true)).toBe('high');
  });
});
