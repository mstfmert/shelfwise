import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, FlatList, ScrollView, StyleSheet, View } from 'react-native';

import { useActiveItems, useRemoveItem, useReopenItem, useResolveItem } from '@/data/queries';
import { useToday } from '@/data/useToday';
import { countByStatus, filterByExpiry, sortByExpiry, type ExpiryFilter } from '@/domain/expiry';
import type { ItemOutcome, PantryItem } from '@/domain/pantry';
import { usePantryFilterStore } from '@/state/pantryFilterStore';
import { useToastStore } from '@/state/toastStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { PantryItemRow } from '@/ui/components/PantryItemRow';
import { StateView } from '@/ui/components/StateView';
import { spacing, usePalette } from '@/ui/theme';

const FILTERS: ExpiryFilter[] = ['all', 'expired', 'soon', 'fresh'];

export default function PantryScreen() {
  const { t } = useTranslation();
  const palette = usePalette();
  const today = useToday();
  const { data: items, isPending, isError, refetch } = useActiveItems();
  const filter = usePantryFilterStore((s) => s.filter);
  const setFilter = usePantryFilterStore((s) => s.setFilter);
  const resolve = useResolveItem();
  const reopen = useReopenItem();
  const remove = useRemoveItem();
  const showToast = useToastStore((s) => s.show);

  const counts = useMemo(() => countByStatus(items ?? [], today), [items, today]);
  const visible = useMemo(
    () => sortByExpiry(filterByExpiry(items ?? [], filter, today)),
    [items, filter, today],
  );

  const onResolve = useCallback(
    (item: PantryItem, outcome: ItemOutcome) => {
      resolve.mutate(
        { id: item.id, outcome },
        {
          onSuccess: () =>
            showToast({
              message: t(outcome === 'used' ? 'pantry.markedUsed' : 'pantry.markedWasted', {
                name: item.name,
              }),
              actionLabel: t('common.undo'),
              onAction: () => reopen.mutate(item.id),
            }),
        },
      );
    },
    [resolve, reopen, showToast, t],
  );

  const onDelete = useCallback(
    (item: PantryItem) => {
      Alert.alert(t('pantry.deleteConfirmTitle'), t('pantry.deleteConfirmBody', { name: item.name }), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.delete'), style: 'destructive', onPress: () => remove.mutate(item.id) },
      ]);
    },
    [remove, t],
  );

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
  const filterCount = (value: ExpiryFilter) => (value === 'all' ? total : counts[value]);

  return (
    <FlatList
      data={visible}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => (
        <PantryItemRow item={item} today={today} onResolve={onResolve} onDelete={onDelete} />
      )}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        total > 0 ? (
          <View style={styles.header}>
            <AppText muted testID="pantry-count">
              {t('pantry.count', { count: total })}
            </AppText>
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
                onPress={() => router.navigate('/')}
              />
            }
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
  header: { gap: spacing.sm, marginBottom: spacing.xs },
  filters: { gap: spacing.sm, paddingVertical: spacing.xs },
});
