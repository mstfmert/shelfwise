import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { MIN_TOUCH_TARGET, radius, spacing, usePalette } from '../theme';
import { AppText } from './AppText';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
type Variant = 'primary' | 'tonal' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps extends Omit<PressableProps, 'children'> {
  label: string;
  icon?: IconName;
  variant?: Variant;
  loading?: boolean;
  compact?: boolean;
  /** Shows only the icon; the label is still announced by screen readers. */
  iconOnly?: boolean;
}

export function Button({
  label,
  icon,
  variant = 'primary',
  loading = false,
  compact = false,
  iconOnly = false,
  disabled,
  style,
  ...rest
}: ButtonProps) {
  const palette = usePalette();
  const isDisabled = disabled || loading;
  const colors = {
    primary: { background: palette.primary, text: palette.onPrimary, border: palette.primary },
    tonal: {
      background: palette.primaryContainer,
      text: palette.onPrimaryContainer,
      border: palette.primaryContainer,
    },
    secondary: { background: palette.surface, text: palette.primary, border: palette.border },
    danger: { background: palette.surface, text: palette.danger, border: palette.danger },
    ghost: { background: 'transparent', text: palette.primary, border: 'transparent' },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={(state) => [
        styles.base,
        compact && styles.compact,
        iconOnly && styles.iconOnly,
        { backgroundColor: colors.background, borderColor: colors.border },
        state.pressed && styles.pressed,
        isDisabled && styles.disabled,
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={colors.text} />
        ) : icon ? (
          <MaterialCommunityIcons name={icon} size={20} color={colors.text} importantForAccessibility="no" />
        ) : null}
        {iconOnly && icon ? null : (
          // One line: on Android a label that only just fits is otherwise wrapped and its
          // last word clipped. The full label is still read out by screen readers.
          <AppText variant="label" color={colors.text} style={styles.label} numberOfLines={1}>
            {label}
          </AppText>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    minWidth: MIN_TOUCH_TARGET,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    justifyContent: 'center',
  },
  compact: { minHeight: MIN_TOUCH_TARGET, paddingHorizontal: spacing.md },
  iconOnly: { paddingHorizontal: 0, width: MIN_TOUCH_TARGET, borderRadius: radius.pill },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  label: { textAlign: 'center', flexShrink: 1 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.45 },
});
