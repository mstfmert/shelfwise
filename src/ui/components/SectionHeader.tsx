import { Pressable, StyleSheet, View } from 'react-native';

import { MIN_TOUCH_TARGET, spacing, usePalette } from '../theme';
import { AppText } from './AppText';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  actionTestID?: string;
}

export function SectionHeader({ title, actionLabel, onAction, actionTestID }: SectionHeaderProps) {
  const palette = usePalette();
  return (
    <View style={styles.row}>
      <AppText variant="heading" style={styles.title}>
        {title}
      </AppText>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}
          testID={actionTestID}
        >
          <AppText variant="label" color={palette.primary}>
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  title: { flex: 1 },
  action: { minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', paddingHorizontal: spacing.xs },
});
