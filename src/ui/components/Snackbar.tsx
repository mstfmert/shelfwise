import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, ReduceMotion } from 'react-native-reanimated';

import { useToastStore } from '@/state/toastStore';

import { MIN_TOUCH_TARGET, radius, spacing, usePalette } from '../theme';
import { AppText } from './AppText';

const VISIBLE_MS = 5000;
/** Leave screen-reader users more time to reach the undo button. */
const VISIBLE_MS_SCREEN_READER = 10000;

export function Snackbar({ bottomOffset = 0 }: { bottomOffset?: number }) {
  const toast = useToastStore((s) => s.toast);
  const dismiss = useToastStore((s) => s.dismiss);
  const palette = usePalette();

  useEffect(() => {
    if (!toast) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    AccessibilityInfo.announceForAccessibility(toast.message);
    void AccessibilityInfo.isScreenReaderEnabled().then((enabled) => {
      if (cancelled) return;
      timer = setTimeout(() => dismiss(toast.id), enabled ? VISIBLE_MS_SCREEN_READER : VISIBLE_MS);
    });
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [toast, dismiss]);

  if (!toast) return null;

  return (
    <Animated.View
      key={toast.id}
      entering={FadeInDown.reduceMotion(ReduceMotion.System)}
      exiting={FadeOutDown.reduceMotion(ReduceMotion.System)}
      style={[styles.wrapper, { bottom: bottomOffset + spacing.md }]}
      accessibilityLiveRegion="polite"
    >
      <View style={[styles.toast, { backgroundColor: palette.text }]} testID="snackbar">
        <AppText color={palette.background} style={styles.message}>
          {toast.message}
        </AppText>
        {toast.actionLabel && toast.onAction ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={toast.actionLabel}
            onPress={() => {
              toast.onAction?.();
              dismiss(toast.id);
            }}
            style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}
            testID="snackbar-action"
          >
            <AppText variant="label" color={palette.inversePrimary}>
              {toast.actionLabel}
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', left: spacing.lg, right: spacing.lg },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    paddingVertical: spacing.xs,
    minHeight: 56,
  },
  message: { flex: 1, paddingVertical: spacing.sm },
  action: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
});
