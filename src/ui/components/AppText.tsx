import { StyleSheet, Text, type TextProps } from 'react-native';

import { typography, usePalette, type TypographyVariant } from '../theme';

interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: string;
  muted?: boolean;
}

const HEADER_VARIANTS: readonly TypographyVariant[] = ['display', 'title', 'heading'];

/**
 * Text that always scales with the system font size. Display, title and heading
 * text is exposed to screen readers as a header so users can jump between sections.
 */
export function AppText({ variant = 'body', color, muted, style, ...rest }: AppTextProps) {
  const palette = usePalette();
  const isHeader = HEADER_VARIANTS.includes(variant);
  return (
    <Text
      accessibilityRole={isHeader ? 'header' : undefined}
      allowFontScaling
      maxFontSizeMultiplier={isHeader ? 2 : 3}
      style={[styles[variant], { color: color ?? (muted ? palette.textMuted : palette.text) }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create(typography);
