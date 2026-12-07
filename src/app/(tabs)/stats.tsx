import { router } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useActiveItems, useResolvedItems } from '@/data/queries';
import { useToday } from '@/data/useToday';
import type { LocalDate } from '@/domain/dates';
import { countByStatus, type ExpiryFilter } from '@/domain/expiry';
import { moneySince, startOfMonth, type MoneySummary } from '@/domain/money';
import { monthlyOutcomes, wasteRate } from '@/domain/stats';
import { usePantryFilterStore } from '@/state/pantryFilterStore';
import { AppText } from '@/ui/components/AppText';
import { Card } from '@/ui/components/Card';
import { IconTitle } from '@/ui/components/IconTitle';
import { MonthlyChart } from '@/ui/components/MonthlyChart';
import { formatMoney, formatPercent } from '@/ui/format';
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

function MoneyColumn({ title, summary, testID }: { title: string; summary: MoneySummary; testID: string }) {
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const used = formatMoney(summary.usedCents, i18n.language);
  const wasted = formatMoney(summary.wastedCents, i18n.language);
  const total = summary.usedCents + summary.wastedCents;
  return (
    <View
      style={[styles.moneyColumn, { backgroundColor: palette.surfaceMuted }]}
      accessible
      accessibilityLabel={t('stats.moneyLabel', { period: title, used, wasted })}
      testID={testID}
    >
      <AppText variant="overline" muted>
        {title}
      </AppText>
      <View style={styles.moneyLine}>
        <View style={[styles.dot, { backgroundColor: palette.used }]} />
        <AppText variant="caption" muted style={styles.flex}>
          {t('stats.used')}
        </AppText>
        <AppText variant="bodyStrong">{used}</AppText>
      </View>
      <View style={styles.moneyLine}>
        <View style={[styles.dot, { backgroundColor: palette.wasted }]} />
        <AppText variant="caption" muted style={styles.flex}>
          {t('stats.wasted')}
        </AppText>
        <AppText variant="bodyStrong" color={summary.wastedCents > 0 ? palette.wasted : palette.text}>
          {wasted}
        </AppText>
      </View>
      <View style={[styles.split, { backgroundColor: palette.hairline }]}>
        {total > 0 ? (
          <>
            <View style={{ flex: summary.usedCents, backgroundColor: palette.used }} />
            <View style={{ flex: summary.wastedCents, backgroundColor: palette.wasted }} />
          </>
        ) : null}
      </View>
    </View>
  );
}

function MoneyCard({
  resolved,
  today,
  firstMonth,
}: {
  resolved: Parameters<typeof moneySince>[0];
  today: LocalDate;
  firstMonth: string | undefined;
}) {
  const { t } = useTranslation();
  const month = useMemo(() => moneySince(resolved, startOfMonth(today)), [resolved, today]);
  const half = useMemo(
    () => moneySince(resolved, (firstMonth ? `${firstMonth}-01` : startOfMonth(today)) as LocalDate),
    [resolved, today, firstMonth],
  );
  const hasPrices = half.usedCents + half.wastedCents > 0;

  return (
    <Card testID="stats-money">
      <IconTitle icon="cash-multiple" title={t('stats.money')} />
      {hasPrices ? (
        <>
          <AppText variant="caption" muted>
            {t('stats.moneyHint')}
          </AppText>
          <View style={styles.moneyRow}>
            <MoneyColumn title={t('stats.thisMonth')} summary={month} testID="stats-money-month" />
            <MoneyColumn title={t('stats.last6Months')} summary={half} testID="stats-money-half" />
          </View>
          {half.unpriced > 0 ? (
            <AppText variant="caption" muted>
              {t('stats.moneyUnpriced', { count: half.unpriced })}
            </AppText>
          ) : null}
        </>
      ) : (
        <AppText muted>{t('stats.moneyEmpty')}</AppText>
      )}
    </Card>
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

      <MoneyCard resolved={resolved} today={today} firstMonth={months[0]?.month} />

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
  flex: { flex: 1 },
  moneyRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  moneyColumn: { flexGrow: 1, flexBasis: 140, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  moneyLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  split: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden' },
});
