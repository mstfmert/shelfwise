import { StyleSheet, Text, type TextProps } from 'react-native';

import { usePalette } from '../theme';

type Variant = 'title' | 'heading' | 'body' | 'bodyStrong' | 'caption' | 'label';

interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  muted?: boolean;
}

/**
 * Text that always scales with the system font size. Titles and headings are
 * exposed to screen readers as headers so users can jump between sections.
 */
export function AppText({ variant = 'body', color, muted, style, ...rest }: AppTextProps) {
  const palette = usePalette();
  const isHeader = variant === 'title' || variant === 'heading';
  return (
    <Text
      accessibilityRole={isHeader ? 'header' : undefined}
      allowFontScaling
      maxFontSizeMultiplier={variant === 'title' ? 2 : 3}
      style={[styles[variant], { color: color ?? (muted ? palette.textMuted : palette.text) }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  caption: { fontSize: 14, lineHeight: 20 },
  label: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
});
