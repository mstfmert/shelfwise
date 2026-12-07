import { StyleSheet, View, type ViewProps } from 'react-native';

import { radius, spacing, usePalette } from '../theme';

export function Card({ style, ...rest }: ViewProps) {
  const palette = usePalette();
  return (
    <View
      style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.surfaceMuted }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
  },
});
