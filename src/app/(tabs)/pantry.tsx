import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition, ReduceMotion } from 'react-native-reanimated';

import { useActiveItems } from '@/data/queries';
import { useItemActions } from '@/data/useItemActions';
import { useToday } from '@/data/useToday';
import { countByStatus, filterByExpiry, sortByExpiry, type ExpiryFilter } from '@/domain/expiry';
import { STORAGE_LOCATIONS, type ItemOutcome, type PantryItem } from '@/domain/pantry';
import { countByLocation, filterByLocation, matchesSearch, type LocationFilter } from '@/domain/search';
import { usePantryFilterStore } from '@/state/pantryFilterStore';
import { useSettingsStore } from '@/state/settingsStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { PantryItemRow } from '@/ui/components/PantryItemRow';
import { SearchField } from '@/ui/components/SearchField';
import { SegmentedControl } from '@/ui/components/SegmentedControl';
import { StateView } from '@/ui/components/StateView';
import { LOCATION_ICONS } from '@/ui/components/Thumbnail';
import { MIN_TOUCH_TARGET, radius, spacing, usePalette } from '@/ui/theme';

const FILTERS: ExpiryFilter[] = ['all', 'expired', 'soon', 'fresh'];
const LOCATIONS: LocationFilter[] = ['all', ...STORAGE_LOCATIONS];

const layout = LinearTransition.springify().damping(18).reduceMotion(ReduceMotion.System);

function SwipeHint() {
  const { t } = useTranslation();
  const palette = usePalette();
  const dismiss = useSettingsStore((s) => s.dismissSwipeHint);
  return (
    <View style={[styles.hint, { backgroundColor: palette.primaryContainer }]} testID="swipe-hint">
      <MaterialCommunityIcons
        name="gesture-swipe-horizontal"
        size={24}
        color={palette.onPrimaryContainer}
        importantForAccessibility="no"
      />
      <AppText variant="caption" color={palette.onPrimaryContainer} style={styles.hintText}>
        {t('pantry.swipeHint')}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('pantry.swipeHintDismiss')}
        onPress={dismiss}
        style={styles.hintButton}
        testID="swipe-hint-dismiss"
      >
        <AppText variant="label" color={palette.onPrimaryContainer}>
          {t('pantry.swipeHintDismiss')}
        </AppText>
      </Pressable>
    </View>
  );
}

export default function PantryScreen() {
  const { t } = useTranslation();
  const palette = usePalette();
  const today = useToday();
  const { data: items, isPending, isError, refetch } = useActiveItems();
  const filter = usePantryFilterStore((s) => s.filter);
  const setFilter = usePantryFilterStore((s) => s.setFilter);
  const location = usePantryFilterStore((s) => s.location);
  const setLocation = usePantryFilterStore((s) => s.setLocation);
  const swipeHintSeen = useSettingsStore((s) => s.swipeHintSeen);
  const [query, setQuery] = useState('');
  const { consume, remove } = useItemActions();

  // Counts follow the search and place, so each chip says what tapping it shows.
  const searched = useMemo(() => (items ?? []).filter((item) => matchesSearch(item, query)), [items, query]);
  const inLocation = useMemo(() => filterByLocation(searched, location), [searched, location]);
  const statusCounts = useMemo(() => countByStatus(inLocation, today), [inLocation, today]);
  const locationCounts = useMemo(() => countByLocation(searched), [searched]);
  const visible = useMemo(
    () => sortByExpiry(filterByExpiry(inLocation, filter, today)),
    [inLocation, filter, today],
  );

  const onResolve = useCallback(
    (item: PantryItem, outcome: ItemOutcome) => void consume(item, outcome),
    [consume],
  );
  const onOpen = useCallback(
    (item: PantryItem) => router.push({ pathname: '/item/[id]', params: { id: String(item.id) } }),
    [],
  );
  const onDelete = useCallback((item: PantryItem) => void remove(item), [remove]);

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={palette.primary} accessibilityLabel={t('common.loading')} />
      </View>
    );
  }

  if (isError) {
    return (
      <StateView
        icon="alert-circle-outline"
        title={t('product.errorTitle.unknown')}
        action={<Button label={t('common.retry')} variant="secondary" onPress={() => void refetch()} />}
      />
    );
  }

  const total = items.length;
  const filterCount = (value: ExpiryFilter) => (value === 'all' ? inLocation.length : statusCounts[value]);

  return (
    <Animated.FlatList
      data={visible}
      keyExtractor={(item) => String(item.id)}
      itemLayoutAnimation={layout}
      renderItem={({ item }) => (
        <Animated.View entering={FadeIn.reduceMotion(ReduceMotion.System)}>
          <PantryItemRow
            item={item}
            today={today}
            onResolve={onResolve}
            onOpen={onOpen}
            onDelete={onDelete}
          />
        </Animated.View>
      )}
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListHeaderComponent={
        total > 0 ? (
          <View style={styles.header}>
            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder={t('pantry.search')}
              clearLabel={t('pantry.clearSearch')}
              testID="pantry-search"
            />
            <SegmentedControl
              segments={LOCATIONS.map((value) => ({
                value,
                label: t(`locations.${value}`),
                icon: value === 'all' ? undefined : LOCATION_ICONS[value],
                count: value === 'all' ? searched.length : locationCounts[value],
              }))}
              value={location}
              onChange={setLocation}
              accessibilityLabel={t('pantry.locationFilterLabel')}
              testIDPrefix="location"
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filters}
              accessibilityRole="tablist"
              accessibilityLabel={t('pantry.filterLabel')}
            >
              {FILTERS.map((value) => (
                <Chip
                  key={value}
                  label={`${t(`pantry.filter.${value}`)} (${filterCount(value)})`}
                  selected={filter === value}
                  onPress={() => setFilter(value)}
                  testID={`filter-${value}`}
                />
              ))}
            </ScrollView>
            <AppText variant="overline" muted testID="pantry-count">
              {t('pantry.count', { count: visible.length })}
            </AppText>
            {!swipeHintSeen && visible.length > 0 ? <SwipeHint /> : null}
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        total === 0 ? (
          <StateView
            testID="pantry-empty"
            icon="fridge-outline"
            title={t('pantry.emptyTitle')}
            body={t('pantry.emptyBody')}
            action={
              <Button
                label={t('pantry.scanFirst')}
                icon="barcode-scan"
                onPress={() => router.navigate('/scan')}
              />
            }
          />
        ) : query.trim() ? (
          <StateView
            icon="magnify-close"
            title={t('pantry.noMatchesTitle')}
            body={t('pantry.noMatchesBody', { query: query.trim() })}
          />
        ) : (
          <StateView
            icon="filter-off-outline"
            title={t('pantry.emptyFilteredTitle')}
            body={t('pantry.emptyFilteredBody')}
          />
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl * 3 },
  header: { gap: spacing.md, marginBottom: spacing.xs },
  filters: { gap: spacing.sm, paddingVertical: 2 },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.lg,
    paddingLeft: spacing.lg,
    paddingVertical: spacing.xs,
  },
  hintText: { flex: 1, paddingVertical: spacing.sm },
  hintButton: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
});
