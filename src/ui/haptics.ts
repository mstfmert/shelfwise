import * as Haptics from 'expo-haptics';

/**
 * Short tactile confirmations. Failures (no vibrator, web, tests) are ignored:
 * haptics only add to what the screen and screen reader already say.
 */
export const haptics = {
  selection() {
    Haptics.selectionAsync().catch(() => undefined);
  },
  success() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  },
  warning() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
  },
  impact() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
  },
};
