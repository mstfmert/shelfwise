import { Platform, useColorScheme, type TextStyle, type ViewStyle } from 'react-native';

import type { NovaGroup, NutriScoreGrade } from '@/api/product';
import type { ExpiryStatus } from '@/domain/expiry';

export interface Palette {
  scheme: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceMuted: string;
  /** Decorative dividers only; never the only thing that tells two controls apart. */
  hairline: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  /** Tinted surfaces: selected chips, the active tab indicator, icon wells. */
  primaryContainer: string;
  onPrimaryContainer: string;
  border: string;
  danger: string;
  warning: string;
  success: string;
  /** Background and text of the expiry status pills. */
  status: Record<ExpiryStatus, { background: string; text: string }>;
  /** Solid status colours for rings and swipe backgrounds (3:1 against the surface). */
  statusStrong: Record<ExpiryStatus, string>;
  used: string;
  wasted: string;
  /** Action colour on an inverted surface (snackbar: text colour as background). */
  inversePrimary: string;
  /** Gradient of the summary card on the Today screen, with the text drawn on it. */
  hero: {
    from: string;
    to: string;
    text: string;
    textMuted: string;
    track: string;
    /** Ring arcs and legend dots on the gradient (3:1 against both ends). */
    segments: Record<ExpiryStatus, string>;
  };
  /** Swipe action backgrounds and their foreground. */
  swipe: { used: string; wasted: string; text: string };
}

const light: Palette = {
  scheme: 'light',
  background: '#F6F5F0',
  surface: '#FFFFFF',
  surfaceMuted: '#EEEDE6',
  hairline: '#E3E2DA',
  text: '#131D17',
  textMuted: '#4E5A53',
  primary: '#17633A',
  onPrimary: '#FFFFFF',
  primaryContainer: '#D3EDDB',
  onPrimaryContainer: '#0A3920',
  border: '#7A877F',
  danger: '#B3261E',
  warning: '#875200',
  success: '#17633A',
  status: {
    expired: { background: '#FDE2E0', text: '#8C1D18' },
    soon: { background: '#FFEBC7', text: '#6B4000' },
    fresh: { background: '#DDF1E3', text: '#14532B' },
  },
  statusStrong: { expired: '#C8372D', soon: '#B76E00', fresh: '#23854D' },
  used: '#17633A',
  wasted: '#B3261E',
  inversePrimary: '#9BE3B0',
  hero: {
    from: '#196B3E',
    to: '#0C3F24',
    text: '#FFFFFF',
    textMuted: '#D3EEDC',
    track: '#2F6B4A',
    segments: { expired: '#FFA59B', soon: '#FFCF7A', fresh: '#A6EBBB' },
  },
  swipe: { used: '#17633A', wasted: '#B3261E', text: '#FFFFFF' },
};

const dark: Palette = {
  scheme: 'dark',
  background: '#0D1210',
  surface: '#161D19',
  surfaceMuted: '#212A25',
  hairline: '#27302B',
  text: '#E7EEE9',
  textMuted: '#AAB8AF',
  primary: '#7FD69C',
  onPrimary: '#0B2615',
  primaryContainer: '#1D4A2F',
  onPrimaryContainer: '#C6F0D3',
  border: '#7F8D85',
  danger: '#FFB4AB',
  warning: '#FFC56E',
  success: '#7FD69C',
  status: {
    expired: { background: '#5C1A15', text: '#FFDAD6' },
    soon: { background: '#4D3300', text: '#FFDDB0' },
    fresh: { background: '#173D24', text: '#C2EFCF' },
  },
  statusStrong: { expired: '#FF8A80', soon: '#F2B24C', fresh: '#6CCB8E' },
  used: '#7FD69C',
  wasted: '#FF8A80',
  inversePrimary: '#17633A',
  hero: {
    from: '#1D5C38',
    to: '#0F2E1D',
    text: '#FFFFFF',
    textMuted: '#C2E3CE',
    track: '#2E5C42',
    segments: { expired: '#FFA59B', soon: '#FFCF7A', fresh: '#A6EBBB' },
  },
  swipe: { used: '#17633A', wasted: '#A8261E', text: '#FFFFFF' },
};

export const palettes = { light, dark } as const;

/**
 * Nutri-Score and NOVA colours follow the official labels; the letter or
 * number on top is always dark or white, whichever has the higher contrast.
 */
export const nutriScoreColors: Record<NutriScoreGrade, { background: string; text: string }> = {
  a: { background: '#038141', text: '#FFFFFF' },
  b: { background: '#85BB2F', text: '#000000' },
  c: { background: '#FECB02', text: '#000000' },
  d: { background: '#EE8100', text: '#000000' },
  e: { background: '#E63E11', text: '#000000' },
};

export const novaColors: Record<NovaGroup, { background: string; text: string }> = {
  1: { background: '#00AA00', text: '#000000' },
  2: { background: '#FFCC00', text: '#000000' },
  3: { background: '#FF6600', text: '#000000' },
  4: { background: '#FF0000', text: '#000000' },
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;
/** Minimum touch target size (Android: 48 dp, iOS: 44 pt). */
export const MIN_TOUCH_TARGET = 48;

/**
 * Inter, loaded at start-up. Each weight is its own family because Android
 * does not pick a weight of a custom font from `fontWeight`.
 */
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extraBold: 'Inter_800ExtraBold',
} as const;

export const typography = {
  display: { fontFamily: fonts.extraBold, fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  title: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32, letterSpacing: -0.5 },
  heading: { fontFamily: fonts.semiBold, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: fonts.semiBold, fontSize: 16, lineHeight: 23 },
  caption: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19 },
  label: { fontFamily: fonts.semiBold, fontSize: 14, lineHeight: 18 },
  overline: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

/** Soft shadow for raised surfaces in the light theme; dark surfaces use a lighter tone instead. */
export function elevation(palette: Palette, level: 1 | 2 = 1): ViewStyle {
  if (palette.scheme === 'dark') return {};
  const blur = level === 1 ? 16 : 28;
  const opacity = level === 1 ? 0.06 : 0.12;
  return Platform.OS === 'web'
    ? {}
    : { boxShadow: `0px ${level * 3}px ${blur}px rgba(19, 29, 23, ${opacity})` };
}

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}
