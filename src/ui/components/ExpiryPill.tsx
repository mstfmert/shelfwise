import { StyleSheet, View } from 'react-native';

import type { ExpiryStatus } from '@/domain/expiry';

import { radius, spacing, usePalette } from '../theme';
import { AppText } from './AppText';

export function ExpiryPill({ status, label }: { status: ExpiryStatus; label: string }) {
  const palette = usePalette();
  const colors = palette.status[status];
  return (
    <View style={[styles.pill, { backgroundColor: colors.background }]}>
      <AppText variant="label" color={colors.text}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
});
