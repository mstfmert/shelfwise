import { useColorScheme } from 'react-native';

import type { NovaGroup, NutriScoreGrade } from '@/api/product';
import type { ExpiryStatus } from '@/domain/expiry';

export interface Palette {
  background: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  border: string;
  danger: string;
  warning: string;
  success: string;
  /** Background and text of the expiry status pills. */
  status: Record<ExpiryStatus, { background: string; text: string }>;
  used: string;
  wasted: string;
  /** Action colour on an inverted surface (snackbar: text colour as background). */
  inversePrimary: string;
}

const light: Palette = {
  background: '#F6F7F4',
  surface: '#FFFFFF',
  surfaceMuted: '#ECEFE9',
  text: '#16201A',
  textMuted: '#4D5A51',
  primary: '#1B6B3A',
  onPrimary: '#FFFFFF',
  border: '#7A887E',
  danger: '#B3261E',
  warning: '#8A5300',
  success: '#1B6B3A',
  status: {
    expired: { background: '#FDE2E0', text: '#8C1D18' },
    soon: { background: '#FFEBC7', text: '#6B4000' },
    fresh: { background: '#D9F0DF', text: '#14532B' },
  },
  used: '#1B6B3A',
  wasted: '#B3261E',
  inversePrimary: '#9BE3B0',
};

const dark: Palette = {
  background: '#101512',
  surface: '#1A211C',
  surfaceMuted: '#252E28',
  text: '#E8EEE9',
  textMuted: '#AEBBB2',
  primary: '#7FD69C',
  onPrimary: '#0B2615',
  border: '#7F8D83',
  danger: '#FFB4AB',
  warning: '#FFC56E',
  success: '#7FD69C',
  status: {
    expired: { background: '#5C1A15', text: '#FFDAD6' },
    soon: { background: '#4D3300', text: '#FFDDB0' },
    fresh: { background: '#173D24', text: '#C2EFCF' },
  },
  used: '#7FD69C',
  wasted: '#FF8A80',
  inversePrimary: '#1B6B3A',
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
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;
/** Minimum touch target size (Android: 48 dp, iOS: 44 pt). */
export const MIN_TOUCH_TARGET = 48;

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}
