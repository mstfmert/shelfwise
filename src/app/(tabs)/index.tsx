import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useActiveItems, useResolvedItems, useShoppingList } from '@/data/queries';
import { useItemActions } from '@/data/useItemActions';
import { useRecipeSuggestions } from '@/data/useRecipeSuggestions';
import { useToday } from '@/data/useToday';
import { atLocalTime } from '@/domain/dates';
import { countByStatus, daysUntilExpiry, getExpiryStatus, sortByExpiry } from '@/domain/expiry';
import { moneySince, startOfMonth } from '@/domain/money';
import { STORAGE_LOCATIONS, type PantryItem } from '@/domain/pantry';
import { countByLocation } from '@/domain/search';
import { monthlyOutcomes, wasteRate } from '@/domain/stats';
import { usePantryFilterStore } from '@/state/pantryFilterStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { ExpiryPill } from '@/ui/components/ExpiryPill';
import { ProgressRing } from '@/ui/components/ProgressRing';
import { RecipeCard } from '@/ui/components/RecipeCard';
import { SectionHeader } from '@/ui/components/SectionHeader';
import { Skeleton } from '@/ui/components/Skeleton';
import { LOCATION_ICONS, Thumbnail } from '@/ui/components/Thumbnail';
import { expiryText, formatMoney, formatPercent } from '@/ui/format';
import { haptics } from '@/ui/haptics';
import { elevation, fonts, MIN_TOUCH_TARGET, radius, spacing, usePalette, type Palette } from '@/ui/theme';

/** How many items the "use these first" strip shows at most. */
const URGENT_LIMIT = 10;
const RECIPE_LIMIT = 3;

function greetingKey(hour: number) {
  if (hour < 12) return 'today.greeting.morning';
  if (hour < 18) return 'today.greeting.afternoon';
  return 'today.greeting.evening';
}

const enter = (index: number) =>
  FadeInDown.delay(index * 70)
    .duration(420)
    .reduceMotion(ReduceMotion.System);

function Gradient({ palette, id }: { palette: Palette; id: string }) {
  return (
    <Svg style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={palette.hero.from} />
          <Stop offset="1" stopColor={palette.hero.to} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

function SummaryCard({ items }: { items: PantryItem[] }) {
  const { t } = useTranslation();
  const palette = usePalette();
  const today = useToday();
  const counts = countByStatus(items, today);
  const attention = counts.expired + counts.soon;
  const legend = [
    { key: 'expired' as const, label: t('pantry.filter.expired'), value: counts.expired },
    { key: 'soon' as const, label: t('pantry.filter.soon'), value: counts.soon },
    { key: 'fresh' as const, label: t('pantry.filter.fresh'), value: counts.fresh },
  ];

  return (
    <View style={[styles.hero, elevation(palette, 2)]} testID="today-summary">
      <Gradient palette={palette} id="summary" />
      <View
        style={styles.heroRow}
        accessible
        accessibilityLabel={`${
          attention > 0 ? t('today.attention', { count: attention }) : t('today.allFresh')
        }. ${t('today.ringLabel', { total: items.length, ...counts })}`}
      >
        <ProgressRing
          size={124}
          strokeWidth={12}
          trackColor={palette.hero.track}
          segments={legend.map((entry) => ({ value: entry.value, color: palette.hero.segments[entry.key] }))}
        >
          <AppText style={styles.ringNumber} color={palette.hero.text} maxFontSizeMultiplier={1.4}>
            {items.length}
          </AppText>
          <AppText variant="caption" color={palette.hero.textMuted} maxFontSizeMultiplier={1.4}>
            {t('today.inPantry')}
          </AppText>
        </ProgressRing>
        <View style={styles.heroText}>
          <AppText variant="heading" color={palette.hero.text}>
            {attention > 0 ? t('today.attention', { count: attention }) : t('today.allFresh')}
          </AppText>
          {legend.map((entry) => (
            <View key={entry.key} style={styles.legendRow}>
              <View style={[styles.dot, { backgroundColor: palette.hero.segments[entry.key] }]} />
              <AppText variant="caption" color={palette.hero.textMuted} style={styles.legendLabel}>
                {entry.label}
              </AppText>
              <AppText variant="label" color={palette.hero.text}>
                {entry.value}
              </AppText>
            </View>
          ))}
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('today.scan')}
        onPress={() => router.navigate('/scan')}
        style={({ pressed }) => [
          styles.heroButton,
          { backgroundColor: palette.hero.text },
          pressed && styles.pressed,
        ]}
        testID="today-scan"
      >
        <MaterialCommunityIcons name="barcode-scan" size={20} color={palette.hero.to} />
        <AppText variant="label" color={palette.hero.to}>
          {t('today.scan')}
        </AppText>
      </Pressable>
    </View>
  );
}

function UrgentCard({ item, onUsed }: { item: PantryItem; onUsed: (item: PantryItem) => void }) {
  const { t } = useTranslation();
  const today = useToday();
  const days = daysUntilExpiry(item.expiryDate, today);
  const status = getExpiryStatus(item.expiryDate, today);
  const expiry = expiryText(t, days);
  return (
    <Card style={styles.urgent} testID={`urgent-${item.id}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${expiry}`}
        accessibilityHint={t('pantry.openHint')}
        onPress={() => router.push({ pathname: '/item/[id]', params: { id: String(item.id) } })}
        style={styles.urgentBody}
      >
        <Thumbnail uri={item.imageUrl} location={item.location} size={52} />
        <AppText variant="bodyStrong" numberOfLines={2} style={styles.urgentName}>
          {item.name}
        </AppText>
        <ExpiryPill status={status} label={expiry} />
      </Pressable>
      <Button
        label={t('today.quickUsed', { name: item.name })}
        icon="check"
        iconOnly
        variant="tonal"
        compact
        onPress={() => {
          haptics.success();
          onUsed(item);
        }}
        style={styles.urgentAction}
        testID={`urgent-used-${item.id}`}
      />
    </Card>
  );
}

function PlaceTile({ location, count }: { location: (typeof STORAGE_LOCATIONS)[number]; count: number }) {
  const { t } = useTranslation();
  const palette = usePalette();
  const show = usePantryFilterStore((s) => s.show);
  const label = t(`locations.${location}`);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('today.placeLabel', { place: label, count })}
      onPress={() => {
        show({ location });
        router.navigate('/pantry');
      }}
      style={({ pressed }) => [
        styles.place,
        { backgroundColor: palette.surface, borderColor: palette.hairline },
        elevation(palette),
        pressed && styles.pressed,
      ]}
      testID={`place-${location}`}
    >
      <View style={[styles.well, { backgroundColor: palette.primaryContainer }]}>
        <MaterialCommunityIcons
          name={LOCATION_ICONS[location]}
          size={22}
          color={palette.onPrimaryContainer}
        />
      </View>
      <AppText variant="title">{count}</AppText>
      <AppText variant="caption" muted numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

function MonthCard() {
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const today = useToday();
  const { data: resolved = [] } = useResolvedItems(today, 1);
  const month = useMemo(() => monthlyOutcomes(resolved, today, 1), [resolved, today]);
  const current = month[0] ?? { used: 0, wasted: 0 };
  const rate = wasteRate(month);
  const total = current.used + current.wasted;
  const money = useMemo(() => moneySince(resolved, startOfMonth(today)), [resolved, today]);
  const wastedMoney =
    money.wastedCents > 0
      ? t('today.moneyWasted', { amount: formatMoney(money.wastedCents, i18n.language) })
      : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        `${t('today.thisMonth')}: ${current.used} ${t('today.used')}, ${current.wasted} ${t('today.wasted')}`,
        wastedMoney,
      ]
        .filter(Boolean)
        .join('. ')}
      accessibilityHint={t('stats.showItems')}
      onPress={() => router.navigate('/stats')}
      testID="today-month"
    >
      <Card>
        <View style={styles.monthRow}>
          <View style={styles.monthStat}>
            <AppText variant="display" color={palette.used}>
              {current.used}
            </AppText>
            <AppText variant="caption" muted>
              {t('today.used')}
            </AppText>
          </View>
          <View style={styles.monthStat}>
            <AppText variant="display" color={palette.wasted}>
              {current.wasted}
            </AppText>
            <AppText variant="caption" muted>
              {t('today.wasted')}
            </AppText>
          </View>
          {rate !== null ? (
            <View style={[styles.rate, { backgroundColor: palette.surfaceMuted }]}>
              <AppText variant="heading">{formatPercent(rate, i18n.language)}</AppText>
              <AppText variant="caption" muted>
                {t('stats.wasteRate')}
              </AppText>
            </View>
          ) : null}
        </View>
        {total > 0 ? (
          <View style={[styles.split, { backgroundColor: palette.surfaceMuted }]}>
            <View style={{ flex: current.used, backgroundColor: palette.used }} />
            <View style={{ flex: current.wasted, backgroundColor: palette.wasted }} />
          </View>
        ) : null}
        {wastedMoney ? (
          <View style={styles.moneyRow}>
            <MaterialCommunityIcons
              name="cash-remove"
              size={18}
              color={palette.wasted}
              importantForAccessibility="no"
            />
            <AppText variant="label" color={palette.wasted} testID="today-money-wasted">
              {wastedMoney}
            </AppText>
          </View>
        ) : null}
      </Card>
    </Pressable>
  );
}

function ShoppingCard() {
  const { t } = useTranslation();
  const palette = usePalette();
  const { data: list = [] } = useShoppingList();
  const toBuy = list.filter((item) => !item.checked).length;
  const preview = list
    .filter((item) => !item.checked)
    .slice(0, 3)
    .map((item) => item.name)
    .join(', ');
  const subtitle = toBuy > 0 ? t('today.shoppingCount', { count: toBuy }) : t('today.shoppingEmpty');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('today.shopping')}, ${subtitle}`}
      onPress={() => router.push('/shopping')}
      style={({ pressed }) => pressed && styles.pressed}
      testID="today-shopping"
    >
      <Card style={styles.shopping}>
        <View style={[styles.well, { backgroundColor: palette.primaryContainer }]}>
          <MaterialCommunityIcons
            name="cart-outline"
            size={22}
            color={palette.onPrimaryContainer}
            importantForAccessibility="no"
          />
        </View>
        <View style={styles.flex}>
          <AppText variant="bodyStrong">{subtitle}</AppText>
          {preview ? (
            <AppText variant="caption" muted numberOfLines={1}>
              {preview}
            </AppText>
          ) : null}
        </View>
        <MaterialCommunityIcons
          name="chevron-right"
          size={24}
          color={palette.textMuted}
          importantForAccessibility="no"
        />
      </Card>
    </Pressable>
  );
}

/** Up to three recipes that use what is in the pantry, food that expires soon first. */
function CookSection() {
  const { t } = useTranslation();
  const { suggestions, language } = useRecipeSuggestions();
  const top = suggestions.slice(0, RECIPE_LIMIT);
  if (top.length === 0) return null;
  return (
    <Animated.View entering={enter(3)} style={styles.section}>
      <SectionHeader
        title={t('today.cook')}
        actionLabel={t('today.seeAll')}
        onAction={() => router.push('/recipes')}
        actionTestID="today-recipes-all"
      />
      <FlatList
        horizontal
        data={top}
        keyExtractor={(item) => item.recipe.id}
        renderItem={({ item, index }) => (
          <RecipeCard
            suggestion={item}
            language={language}
            onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: item.recipe.id } })}
            style={styles.recipeCard}
            testID={`today-recipe-${index}`}
          />
        )}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.urgentList}
        style={styles.bleed}
        testID="today-recipes"
      />
    </Animated.View>
  );
}

function EmptyToday() {
  const { t } = useTranslation();
  const palette = usePalette();
  return (
    <View style={[styles.hero, styles.empty, elevation(palette, 2)]} testID="today-empty">
      <Gradient palette={palette} id="empty" />
      <View style={[styles.emptyIcon, { backgroundColor: palette.hero.track }]}>
        <MaterialCommunityIcons name="basket-outline" size={44} color={palette.hero.text} />
      </View>
      <AppText variant="title" color={palette.hero.text} style={styles.centerText}>
        {t('today.emptyTitle')}
      </AppText>
      <AppText color={palette.hero.textMuted} style={styles.centerText}>
        {t('today.emptyBody')}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('today.scan')}
        onPress={() => router.navigate('/scan')}
        style={({ pressed }) => [
          styles.heroButton,
          { backgroundColor: palette.hero.text },
          pressed && styles.pressed,
        ]}
        testID="today-scan"
      >
        <MaterialCommunityIcons name="barcode-scan" size={20} color={palette.hero.to} />
        <AppText variant="label" color={palette.hero.to}>
          {t('today.scan')}
        </AppText>
      </Pressable>
    </View>
  );
}

export default function TodayScreen() {
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { data: items, isPending } = useActiveItems();
  const { consume } = useItemActions();
  const show = usePantryFilterStore((s) => s.show);

  const urgent = useMemo(
    () =>
      sortByExpiry(items ?? [])
        .filter((item) => getExpiryStatus(item.expiryDate, today) !== 'fresh')
        .slice(0, URGENT_LIMIT),
    [items, today],
  );
  const places = useMemo(() => countByLocation(items ?? []), [items]);
  const date = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(atLocalTime(today, 12));

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.lg }]}
      testID="today-screen"
    >
      <Animated.View entering={enter(0)} style={styles.greeting}>
        <AppText variant="overline" muted>
          {date}
        </AppText>
        <AppText variant="display">{t(greetingKey(new Date().getHours()))}</AppText>
      </Animated.View>

      {isPending ? (
        <Skeleton height={236} radius={radius.xl} />
      ) : !items || items.length === 0 ? (
        <Animated.View entering={enter(1)}>
          <EmptyToday />
        </Animated.View>
      ) : (
        <>
          <Animated.View entering={enter(1)}>
            <SummaryCard items={items} />
          </Animated.View>

          <Animated.View entering={enter(2)} style={styles.section}>
            <SectionHeader
              title={t('today.useFirst')}
              actionLabel={urgent.length > 0 ? t('today.seeAll') : undefined}
              onAction={() => {
                show({ filter: 'soon' });
                router.navigate('/pantry');
              }}
              actionTestID="today-see-all"
            />
            {urgent.length === 0 ? (
              <Card flat style={styles.calm}>
                <MaterialCommunityIcons
                  name="leaf"
                  size={22}
                  color={palette.primary}
                  importantForAccessibility="no"
                />
                <AppText muted style={styles.flex}>
                  {t('today.useFirstEmpty')}
                </AppText>
              </Card>
            ) : (
              <FlatList
                horizontal
                data={urgent}
                keyExtractor={(item) => String(item.id)}
                renderItem={({ item }) => <UrgentCard item={item} onUsed={(i) => void consume(i, 'used')} />}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.urgentList}
                style={styles.bleed}
              />
            )}
          </Animated.View>

          <CookSection />

          <Animated.View entering={enter(3)} style={styles.section}>
            <SectionHeader title={t('today.places')} />
            <View style={styles.places}>
              {STORAGE_LOCATIONS.map((location) => (
                <PlaceTile key={location} location={location} count={places[location]} />
              ))}
            </View>
          </Animated.View>

          <Animated.View entering={enter(4)} style={styles.section}>
            <SectionHeader title={t('today.thisMonth')} />
            <MonthCard />
          </Animated.View>
        </>
      )}

      {isPending ? null : (
        <Animated.View entering={enter(5)} style={styles.section}>
          <SectionHeader title={t('today.shopping')} />
          <ShoppingCard />
        </Animated.View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxl * 3 },
  greeting: { gap: spacing.xs },
  section: { gap: spacing.md },
  hero: { borderRadius: radius.xl, overflow: 'hidden', padding: spacing.xl, gap: spacing.xl },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl, flexWrap: 'wrap' },
  heroText: { flex: 1, minWidth: 150, gap: spacing.sm },
  ringNumber: { fontFamily: fonts.extraBold, fontSize: 34, lineHeight: 38 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  legendLabel: { flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  heroButton: {
    minHeight: 52,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  empty: { alignItems: 'center', gap: spacing.md },
  emptyIcon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  centerText: { textAlign: 'center' },
  bleed: { marginHorizontal: -spacing.lg },
  urgentList: { paddingHorizontal: spacing.lg, gap: spacing.md, paddingVertical: spacing.xs },
  recipeCard: { width: 236 },
  urgent: { width: 192, padding: spacing.md },
  urgentBody: { gap: spacing.sm },
  urgentName: { minHeight: 46 },
  urgentAction: { position: 'absolute', top: spacing.sm, right: spacing.sm },
  calm: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  places: { flexDirection: 'row', gap: spacing.md },
  place: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    gap: spacing.xs,
  },
  well: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl },
  monthStat: { gap: 0 },
  rate: { marginLeft: 'auto', borderRadius: radius.md, padding: spacing.md, alignItems: 'flex-end' },
  moneyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.md },
  shopping: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  split: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', marginTop: spacing.sm },
});
