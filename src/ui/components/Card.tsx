import { StyleSheet, View, type ViewProps } from 'react-native';

import { elevation, radius, spacing, usePalette } from '../theme';

interface CardProps extends ViewProps {
  /** `flat` drops the shadow, for cards inside other cards or lists. */
  flat?: boolean;
}

export function Card({ style, flat = false, ...rest }: CardProps) {
  const palette = usePalette();
  const dark = palette.scheme === 'dark';
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.surface, borderColor: dark || flat ? palette.hairline : 'transparent' },
        !flat && elevation(palette),
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.sm,
  },
});
