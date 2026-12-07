import { router } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useActiveItems, useResolvedItems } from '@/data/queries';
import { useToday } from '@/data/useToday';
import { countByStatus, type ExpiryFilter } from '@/domain/expiry';
import { monthlyOutcomes, wasteRate } from '@/domain/stats';
import { usePantryFilterStore } from '@/state/pantryFilterStore';
import { AppText } from '@/ui/components/AppText';
import { Card } from '@/ui/components/Card';
import { IconTitle } from '@/ui/components/IconTitle';
import { MonthlyChart } from '@/ui/components/MonthlyChart';
import { formatPercent } from '@/ui/format';
import { elevation, MIN_TOUCH_TARGET, radius, spacing, usePalette } from '@/ui/theme';

function StatTile({
  label,
  value,
  color,
  filter,
  testID,
}: {
  label: string;
  value: number;
  color: string;
  filter: ExpiryFilter;
  testID: string;
}) {
  const { t } = useTranslation();
  const palette = usePalette();
  const show = usePantryFilterStore((s) => s.show);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      accessibilityHint={t('stats.showItems')}
      onPress={() => {
        show({ filter });
        router.navigate('/pantry');
      }}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: palette.surface, borderColor: palette.hairline },
        elevation(palette),
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <AppText variant="display" color={color}>
        {value}
      </AppText>
      <AppText variant="caption" muted>
        {label}
      </AppText>
    </Pressable>
  );
}

export default function StatsScreen() {
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const today = useToday();
  const { data: active = [] } = useActiveItems();
  const { data: resolved = [] } = useResolvedItems(today);

  const counts = useMemo(() => countByStatus(active, today), [active, today]);
  const months = useMemo(() => monthlyOutcomes(resolved, today, 6), [resolved, today]);
  const rate = wasteRate(months);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <AppText variant="heading">{t('stats.overview')}</AppText>
      <View style={styles.tiles}>
        <StatTile
          label={t('stats.activeItems')}
          value={active.length}
          color={palette.text}
          filter="all"
          testID="stat-active"
        />
        <StatTile
          label={t('stats.expiringSoon')}
          value={counts.soon}
          color={palette.warning}
          filter="soon"
          testID="stat-soon"
        />
        <StatTile
          label={t('stats.expired')}
          value={counts.expired}
          color={palette.danger}
          filter="expired"
          testID="stat-expired"
        />
      </View>

      <Card>
        <IconTitle icon="chart-bar" title={t('stats.monthly')} />
        <AppText variant="caption" muted>
          {t('stats.monthlyHint')}
        </AppText>
        <MonthlyChart data={months} />
      </Card>

      <Card testID="waste-rate">
        <IconTitle icon="recycle-variant" title={t('stats.wasteRate')} />
        {rate === null ? (
          <AppText muted>{t('stats.wasteRateEmpty')}</AppText>
        ) : (
          <>
            <AppText variant="display" color={rate > 0.25 ? palette.danger : palette.success}>
              {formatPercent(rate, i18n.language)}
            </AppText>
            <AppText muted>
              {t('stats.wasteRateValue', { percent: formatPercent(rate, i18n.language) })}
            </AppText>
          </>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl * 3 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: {
    flexGrow: 1,
    flexBasis: 96,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
  },
  pressed: { opacity: 0.75 },
});
