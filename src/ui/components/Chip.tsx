import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';

import { radius, spacing, usePalette } from '../theme';
import { AppText } from './AppText';
import type { IconName } from './Button';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
  accessibilityHint?: string;
  testID?: string;
}

/**
 * A toggle used for filters and quick choices. Announced as "selected" by screen
 * readers; the selected state also shows a check mark, so it does not rely on colour.
 */
export function Chip({ label, selected, onPress, icon, accessibilityHint, testID }: ChipProps) {
  const palette = usePalette();
  const foreground = selected ? palette.onPrimaryContainer : palette.text;
  const shownIcon: IconName | undefined = selected ? 'check' : icon;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={4}
      testID={testID}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? palette.primaryContainer : palette.surface,
          borderColor: selected ? palette.primaryContainer : palette.border,
        },
        pressed && styles.pressed,
      ]}
    >
      {shownIcon ? (
        <MaterialCommunityIcons
          name={shownIcon}
          size={18}
          color={foreground}
          importantForAccessibility="no"
        />
      ) : null}
      <AppText variant="label" color={foreground}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  pressed: { opacity: 0.8 },
});
