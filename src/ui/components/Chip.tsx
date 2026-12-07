import { Pressable, StyleSheet } from 'react-native';

import { MIN_TOUCH_TARGET, radius, spacing, usePalette } from '../theme';
import { AppText } from './AppText';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  accessibilityHint?: string;
  testID?: string;
}

/** A toggle used for filters and quick choices. Announced as "selected" by screen readers. */
export function Chip({ label, selected, onPress, accessibilityHint, testID }: ChipProps) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected }}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? palette.primary : palette.surface,
          borderColor: selected ? palette.primary : palette.border,
        },
        pressed && styles.pressed,
      ]}
    >
      <AppText variant="label" color={selected ? palette.onPrimary : palette.text}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
});
