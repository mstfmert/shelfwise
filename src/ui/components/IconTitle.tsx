import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { spacing, usePalette } from '../theme';
import { AppText } from './AppText';
import type { IconName } from './Button';

/** Card heading with a tinted icon in front. The icon is decorative. */
export function IconTitle({ icon, title }: { icon: IconName; title: string }) {
  const palette = usePalette();
  return (
    <View style={styles.row}>
      <View style={[styles.well, { backgroundColor: palette.primaryContainer }]}>
        <MaterialCommunityIcons
          name={icon}
          size={20}
          color={palette.onPrimaryContainer}
          importantForAccessibility="no"
        />
      </View>
      <AppText variant="heading" style={styles.title}>
        {title}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xs },
  well: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1 },
});
