import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import type { MonthOutcome } from '@/domain/stats';

import { formatMonthLong, formatMonthShort } from '../format';
import { radius, spacing, usePalette } from '../theme';
import { AppText } from './AppText';

const CHART_HEIGHT = 140;

function Bar({ value, max, color, width }: { value: number; max: number; color: string; width: number }) {
  const height = useSharedValue(0);
  useEffect(() => {
    const target = max === 0 ? 0 : (value / max) * CHART_HEIGHT;
    height.value = withTiming(target, { duration: 500, reduceMotion: ReduceMotion.System });
  }, [value, max, height]);
  const style = useAnimatedStyle(() => ({ height: height.value }));
  return <Animated.View style={[styles.bar, { backgroundColor: color, width }, style]} />;
}

/**
 * Side-by-side bars per month. Bars are hidden from screen readers; each
 * month is one accessible element that reads its numbers out loud instead.
 */
export function MonthlyChart({ data }: { data: MonthOutcome[] }) {
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const max = Math.max(1, ...data.flatMap((m) => [m.used, m.wasted]));

  return (
    <View>
      <View style={styles.legend} importantForAccessibility="no-hide-descendants">
        <LegendItem color={palette.used} label={t('stats.used')} />
        <LegendItem color={palette.wasted} label={t('stats.wasted')} hatched />
      </View>
      <View style={styles.chart}>
        {data.map((month) => (
          <View
            key={month.month}
            accessible
            accessibilityLabel={t('stats.barLabel', {
              month: formatMonthLong(month.month, i18n.language),
              used: month.used,
              wasted: month.wasted,
            })}
            style={styles.month}
            testID={`chart-month-${month.month}`}
          >
            <View style={styles.bars}>
              <Bar value={month.used} max={max} color={palette.used} width={14} />
              <Bar value={month.wasted} max={max} color={palette.wasted} width={8} />
            </View>
            <View style={[styles.axis, { backgroundColor: palette.border }]} />
            <AppText variant="caption" muted maxFontSizeMultiplier={1.5}>
              {formatMonthShort(month.month, i18n.language)}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

function LegendItem({ color, label, hatched }: { color: string; label: string; hatched?: boolean }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, { backgroundColor: color }, hatched && styles.swatchHatched]} />
      <AppText variant="caption">{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', gap: spacing.lg, marginBottom: spacing.md, flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  swatch: { width: 14, height: 14, borderRadius: 3 },
  // Wasted bars are narrower so the two series differ by shape, not only by colour.
  swatchHatched: { width: 8 },
  chart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  month: { flex: 1, alignItems: 'center', gap: spacing.xs },
  bars: { height: CHART_HEIGHT, flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  bar: { borderTopLeftRadius: radius.sm / 2, borderTopRightRadius: radius.sm / 2 },
  axis: { height: 1, alignSelf: 'stretch' },
});
