import { AA_NON_TEXT, AA_TEXT, contrastRatio } from './contrast';
import { novaColors, nutriScoreColors, palettes } from './theme';

describe('contrastRatio', () => {
  it('matches known WCAG values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
  });
});

// Accessibility gate: every text/background pair the app draws must meet WCAG AA.
describe.each(Object.entries(palettes))('%s palette', (_, p) => {
  const textPairs: [string, string, string][] = [
    ['text on background', p.text, p.background],
    ['text on surface', p.text, p.surface],
    ['text on muted surface', p.text, p.surfaceMuted],
    ['muted text on background', p.textMuted, p.background],
    ['muted text on surface', p.textMuted, p.surface],
    ['muted text on muted surface', p.textMuted, p.surfaceMuted],
    ['button label on primary', p.onPrimary, p.primary],
    ['primary text on surface', p.primary, p.surface],
    ['primary text on background', p.primary, p.background],
    ['danger text on surface', p.danger, p.surface],
    ['warning text on surface', p.warning, p.surface],
    ['snackbar text', p.background, p.text],
    ['snackbar action', p.inversePrimary, p.text],
    ...Object.entries(p.status).map(
      ([status, c]) => [`${status} pill`, c.text, c.background] as [string, string, string],
    ),
  ];

  it.each(textPairs)('%s meets 4.5:1', (_, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each([
    ['border on surface', p.border, p.surface],
    ['used bar on surface', p.used, p.surface],
    ['wasted bar on surface', p.wasted, p.surface],
  ])('%s meets 3:1 for UI components', (_, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA_NON_TEXT);
  });
});

describe('label colours', () => {
  it.each(Object.entries({ ...nutriScoreColors, ...novaColors }))('badge %s text meets 4.5:1', (_, c) => {
    expect(contrastRatio(c.text, c.background)).toBeGreaterThanOrEqual(AA_TEXT);
  });
});
