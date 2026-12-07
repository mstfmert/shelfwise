import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing, usePalette } from '../theme';
import { AppText } from './AppText';
import type { IconName } from './Button';

interface StateViewProps {
  icon: IconName;
  title: string;
  body?: string;
  action?: ReactNode;
  testID?: string;
}

/** Full-width message for empty lists, missing products and errors. */
export function StateView({ icon, title, body, action, testID }: StateViewProps) {
  const palette = usePalette();
  return (
    <View style={styles.container} testID={testID}>
      <MaterialCommunityIcons
        name={icon}
        size={48}
        color={palette.textMuted}
        importantForAccessibility="no"
      />
      <AppText variant="heading" style={styles.center}>
        {title}
      </AppText>
      {body ? (
        <AppText muted style={styles.center}>
          {body}
        </AppText>
      ) : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.md, padding: spacing.xl },
  center: { textAlign: 'center' },
});
