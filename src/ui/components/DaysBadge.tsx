import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ExpiryStatus } from '@/domain/expiry';

import { fonts, usePalette } from '../theme';
import { AppText } from './AppText';
import { ProgressRing } from './ProgressRing';

/** Days are shown against a two-week scale: a full ring means two weeks or more. */
const SCALE_DAYS = 14;

/** Days left as a number in a ring. Decorative: the row reads the same out loud. */
export function DaysBadge({
  days,
  status,
  size = 52,
}: {
  days: number;
  status: ExpiryStatus;
  size?: number;
}) {
  const { t } = useTranslation();
  const palette = usePalette();
  const color = palette.statusStrong[status];
  const filled = Math.min(Math.max(days, 0), SCALE_DAYS);

  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <ProgressRing
        size={size}
        strokeWidth={4}
        segments={[{ value: status === 'expired' ? SCALE_DAYS : Math.max(filled, 0.6), color }]}
        total={SCALE_DAYS}
        trackColor={palette.surfaceMuted}
      >
        {status === 'expired' ? (
          <MaterialCommunityIcons name="alert" size={22} color={color} />
        ) : (
          <View style={styles.center}>
            <AppText style={styles.number} color={palette.text} maxFontSizeMultiplier={1.3} numberOfLines={1}>
              {days > 99 ? '99+' : String(days)}
            </AppText>
            <AppText style={styles.unit} muted maxFontSizeMultiplier={1.3} numberOfLines={1}>
              {t('pantry.daysLeft', { count: days })}
            </AppText>
          </View>
        )}
      </ProgressRing>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  number: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 18 },
  unit: { fontFamily: fonts.medium, fontSize: 10, lineHeight: 12 },
});
