import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import type { ExpiryStatus } from '@/domain/expiry';

import { radius, spacing, usePalette } from '../theme';
import { AppText } from './AppText';
import type { IconName } from './Button';

const STATUS_ICONS: Record<ExpiryStatus, IconName> = {
  expired: 'alert-circle',
  soon: 'clock-alert-outline',
  fresh: 'leaf',
};

/** Expiry text in a tinted pill. The icon differs per status, so colour is not the only cue. */
export function ExpiryPill({ status, label }: { status: ExpiryStatus; label: string }) {
  const palette = usePalette();
  const colors = palette.status[status];
  return (
    <View style={[styles.pill, { backgroundColor: colors.background }]}>
      <MaterialCommunityIcons
        name={STATUS_ICONS[status]}
        size={14}
        color={colors.text}
        importantForAccessibility="no"
      />
      <AppText variant="label" color={colors.text} style={styles.label}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    // Stays inside a narrow card; a long label wraps instead.
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  label: { flexShrink: 1 },
});
