import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useItem } from '@/data/queries';
import { useAddToList } from '@/data/useAddToList';
import { useItemActions } from '@/data/useItemActions';
import { useToday } from '@/data/useToday';
import { daysUntilExpiry, getExpiryStatus } from '@/domain/expiry';
import { clampConsumeAmount, MAX_QUANTITY, type ItemOutcome } from '@/domain/pantry';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { DaysBadge } from '@/ui/components/DaysBadge';
import { ExpiryPill } from '@/ui/components/ExpiryPill';
import { Stepper } from '@/ui/components/Stepper';
import { StateView } from '@/ui/components/StateView';
import { LOCATION_ICONS, Thumbnail } from '@/ui/components/Thumbnail';
import { expiryText, formatDate, formatMoney } from '@/ui/format';
import { haptics } from '@/ui/haptics';
import { spacing, usePalette } from '@/ui/theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const itemId = Number(id);
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { data: item, isPending } = useItem(itemId);
  const { consume, remove, isPending: isConsuming } = useItemActions();
  const addToList = useAddToList();
  // `null` means everything; for a multipack the user can lower it.
  const [amount, setAmount] = useState<number | null>(null);

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={palette.primary} accessibilityLabel={t('common.loading')} />
      </View>
    );
  }

  if (!item || item.state !== 'active') {
    return (
      <StateView
        testID="item-missing"
        icon="package-variant-closed-remove"
        title={t('item.notFound')}
        action={<Button label={t('common.close')} variant="secondary" onPress={() => router.back()} />}
      />
    );
  }

  const days = daysUntilExpiry(item.expiryDate, today);
  const status = getExpiryStatus(item.expiryDate, today);
  const take = clampConsumeAmount(amount ?? item.quantity, item.quantity);

  const act = async (outcome: ItemOutcome) => {
    if (outcome === 'used') haptics.success();
    else haptics.warning();
    if (await consume(item, outcome, take)) router.back();
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
      testID="item-screen"
    >
      <Stack.Screen options={{ title: item.name }} />
      <View style={styles.hero}>
        <Thumbnail uri={item.imageUrl} location={item.location} size={88} />
        <View style={styles.heroText}>
          <AppText variant="title" numberOfLines={3} testID="item-name">
            {item.name}
          </AppText>
          {item.brand ? <AppText muted>{item.brand}</AppText> : null}
          <ExpiryPill status={status} label={expiryText(t, days)} />
        </View>
      </View>

      <Card style={styles.facts}>
        <View style={styles.fact}>
          <DaysBadge days={days} status={status} size={44} />
          <View style={styles.factText}>
            <AppText variant="bodyStrong">
              {t('item.expiresOn', { date: formatDate(item.expiryDate, i18n.language) })}
            </AppText>
            <AppText variant="caption" muted>
              {t('item.addedOn', { date: formatDate(item.addedAt, i18n.language) })}
            </AppText>
          </View>
        </View>
        <View style={[styles.divider, { backgroundColor: palette.hairline }]} />
        <View style={styles.fact}>
          <View style={[styles.well, { backgroundColor: palette.primaryContainer }]}>
            <MaterialCommunityIcons
              name={LOCATION_ICONS[item.location]}
              size={22}
              color={palette.onPrimaryContainer}
              importantForAccessibility="no"
            />
          </View>
          <View style={styles.factText}>
            <AppText variant="caption" muted>
              {t('locations.label')}
            </AppText>
            <AppText variant="bodyStrong">{t(`locations.${item.location}`)}</AppText>
          </View>
          <AppText variant="heading" testID="item-quantity">
            {t('pantry.quantity', { count: item.quantity })}
          </AppText>
        </View>
        {item.priceCents !== null ? (
          <>
            <View style={[styles.divider, { backgroundColor: palette.hairline }]} />
            <View style={styles.fact}>
              <View style={[styles.well, { backgroundColor: palette.surfaceMuted }]}>
                <MaterialCommunityIcons
                  name="tag-outline"
                  size={22}
                  color={palette.textMuted}
                  importantForAccessibility="no"
                />
              </View>
              <AppText variant="bodyStrong" style={styles.factText}>
                {t('item.price')}
              </AppText>
              <AppText variant="heading" testID="item-price">
                {formatMoney(item.priceCents, i18n.language)}
              </AppText>
            </View>
          </>
        ) : null}
      </Card>

      <Card>
        {item.quantity > 1 ? (
          <>
            <AppText variant="heading">{t('item.howMany')}</AppText>
            <AppText variant="caption" muted>
              {t('item.howManyHint')}
            </AppText>
            <Stepper
              value={take}
              min={1}
              max={Math.min(item.quantity, MAX_QUANTITY)}
              onChange={setAmount}
              label={t('item.howMany')}
              testIDPrefix="amount"
            />
          </>
        ) : null}
        <View style={styles.actions}>
          <Button
            label={item.quantity > 1 ? t('item.usedCount', { count: take }) : t('item.used')}
            icon="check-circle-outline"
            onPress={() => void act('used')}
            disabled={isConsuming}
            style={styles.action}
            testID="item-used"
          />
          <Button
            label={item.quantity > 1 ? t('item.wastedCount', { count: take }) : t('item.wasted')}
            icon="delete-variant"
            variant="danger"
            onPress={() => void act('wasted')}
            disabled={isConsuming}
            style={styles.action}
            testID="item-wasted"
          />
        </View>
      </Card>

      <Button
        label={t('item.addToList')}
        icon="cart-plus"
        variant="secondary"
        loading={addToList.isPending}
        onPress={() =>
          addToList.add({
            name: item.name,
            barcode: item.barcode,
            brand: item.brand,
            imageUrl: item.imageUrl,
          })
        }
        testID="item-add-to-list"
      />

      <View style={styles.actions}>
        <Button
          label={t('item.editDetails')}
          icon="pencil-outline"
          variant="tonal"
          onPress={() => router.push({ pathname: '/add-item', params: { id: String(item.id) } })}
          style={styles.action}
          testID="item-edit"
        />
        <Button
          label={t('common.delete')}
          icon="trash-can-outline"
          variant="ghost"
          onPress={() =>
            void remove(item).then((deleted) => {
              if (deleted) router.back();
            })
          }
          testID="item-delete"
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.lg },
  hero: { flexDirection: 'row', gap: spacing.lg, alignItems: 'center' },
  heroText: { flex: 1, gap: spacing.xs },
  facts: { gap: spacing.md },
  fact: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  factText: { flex: 1, gap: 2 },
  divider: { height: StyleSheet.hairlineWidth },
  well: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  action: { flexGrow: 1, flexBasis: 140 },
});
