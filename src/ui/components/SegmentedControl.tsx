import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { haptics } from '../haptics';
import { elevation, MIN_TOUCH_TARGET, radius, spacing, usePalette } from '../theme';
import { AppText } from './AppText';
import type { IconName } from './Button';

export interface Segment<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
  /** Read after the label, e.g. "Fridge, 4". */
  count?: number;
}

interface SegmentedControlProps<T extends string> {
  segments: Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
  testIDPrefix?: string;
}

/** One-of-many switch drawn as a pill track. Screen readers hear tabs with a selected state. */
export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  accessibilityLabel,
  testIDPrefix,
}: SegmentedControlProps<T>) {
  const palette = usePalette();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[styles.track, { backgroundColor: palette.surfaceMuted }]}
    >
      {segments.map((segment) => {
        const selected = segment.value === value;
        const color = selected ? palette.text : palette.textMuted;
        return (
          <Pressable
            key={segment.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={
              segment.count === undefined ? segment.label : `${segment.label}, ${segment.count}`
            }
            onPress={() => {
              if (!selected) haptics.selection();
              onChange(segment.value);
            }}
            style={[
              styles.segment,
              selected && [styles.selected, { backgroundColor: palette.surface }, elevation(palette)],
            ]}
            testID={testIDPrefix ? `${testIDPrefix}-${segment.value}` : undefined}
          >
            {segment.icon ? (
              <MaterialCommunityIcons
                name={segment.icon}
                size={18}
                color={color}
                importantForAccessibility="no"
              />
            ) : null}
            <AppText variant="label" color={color} numberOfLines={1} maxFontSizeMultiplier={1.6}>
              {segment.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: radius.md, padding: 3, gap: 3 },
  segment: {
    // Grows from its content, so a long label (German "Kühlschrank") takes more room.
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 'auto',
    minHeight: MIN_TOUCH_TARGET - 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.md - 3,
    paddingHorizontal: spacing.xs,
  },
  selected: {},
});
