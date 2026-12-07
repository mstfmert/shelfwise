import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OffError, type OffErrorKind } from '@/api/openFoodFacts';
import { productName, tagLabel, type Nutrients, type Product } from '@/api/product';
import { useProduct } from '@/data/queries';
import { useAddToList } from '@/data/useAddToList';
import { nutrientLevel, type LevelledNutrient } from '@/domain/nutrition';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { IconTitle } from '@/ui/components/IconTitle';
import { Skeleton } from '@/ui/components/Skeleton';
import { NovaBadge, NutriScoreBadge } from '@/ui/components/ScoreBadges';
import { StateView } from '@/ui/components/StateView';
import { formatAmount, formatDate } from '@/ui/format';
import { elevation, radius, spacing, usePalette } from '@/ui/theme';
import { toLocalDate } from '@/domain/dates';

const NUTRIENT_ORDER: (keyof Nutrients)[] = [
  'energyKcal',
  'fat',
  'saturatedFat',
  'carbohydrates',
  'sugars',
  'fiber',
  'proteins',
  'salt',
];
const NUTRIENT_UNITS: Record<keyof Nutrients, 'kcal' | 'g'> = {
  energyKcal: 'kcal',
  fat: 'g',
  saturatedFat: 'g',
  carbohydrates: 'g',
  sugars: 'g',
  fiber: 'g',
  proteins: 'g',
  salt: 'g',
};
const LEVELLED: Partial<Record<keyof Nutrients, LevelledNutrient>> = {
  fat: 'fat',
  saturatedFat: 'saturatedFat',
  sugars: 'sugars',
  salt: 'salt',
};

function TagList({ tags, empty }: { tags: string[]; empty: string }) {
  const palette = usePalette();
  if (tags.length === 0) return <AppText muted>{empty}</AppText>;
  return (
    <View style={styles.tags}>
      {tags.map((tag) => (
        <View key={tag} style={[styles.tag, { backgroundColor: palette.surfaceMuted }]}>
          <AppText variant="caption">{tagLabel(tag)}</AppText>
        </View>
      ))}
    </View>
  );
}

function NutrientTable({ product }: { product: Product }) {
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const rows = NUTRIENT_ORDER.flatMap((key) => {
    const value = product.nutrients[key];
    return value === null ? [] : [{ key, value }];
  });
  if (rows.length === 0) return <AppText muted>{t('product.noNutrients')}</AppText>;

  return (
    <View>
      {rows.map(({ key, value }, index) => {
        const levelled = LEVELLED[key];
        const level = levelled ? nutrientLevel(levelled, value, product.isBeverage) : null;
        const amount = formatAmount(value, NUTRIENT_UNITS[key], i18n.language);
        const levelText = level ? t(`product.level.${level}`) : null;
        return (
          <View
            key={key}
            accessible
            accessibilityLabel={[t(`product.nutrient.${key}`), amount, levelText].filter(Boolean).join(', ')}
            style={[
              styles.nutrientRow,
              index > 0 && { borderTopColor: palette.hairline, borderTopWidth: StyleSheet.hairlineWidth },
            ]}
          >
            <AppText style={styles.flex}>{t(`product.nutrient.${key}`)}</AppText>
            {level ? (
              <View
                style={[styles.level, { backgroundColor: palette.status[levelStatus(level)].background }]}
              >
                <AppText variant="caption" color={palette.status[levelStatus(level)].text}>
                  {levelText}
                </AppText>
              </View>
            ) : null}
            <AppText variant="bodyStrong">{amount}</AppText>
          </View>
        );
      })}
    </View>
  );
}

function levelStatus(level: 'low' | 'moderate' | 'high') {
  return level === 'low' ? 'fresh' : level === 'moderate' ? 'soon' : 'expired';
}

function ErrorView({ barcode, error, onRetry }: { barcode: string; error: unknown; onRetry: () => void }) {
  const { t } = useTranslation();
  if (error instanceof OffError && error.kind === 'notFound') {
    return (
      <StateView
        testID="product-not-found"
        icon="help-box-outline"
        title={t('product.notFoundTitle')}
        body={t('product.notFoundBody', { code: barcode })}
        action={
          <Button
            label={t('product.addManually')}
            icon="plus"
            onPress={() => router.push({ pathname: '/add-item', params: { barcode } })}
            testID="add-manually"
          />
        }
      />
    );
  }
  const kind: OffErrorKind | 'unknown' = error instanceof OffError ? error.kind : 'unknown';
  return (
    <StateView
      testID="product-error"
      icon={kind === 'network' ? 'wifi-off' : 'alert-circle-outline'}
      title={t(`product.errorTitle.${kind === 'notFound' ? 'unknown' : kind}`)}
      body={t(`product.errorBody.${kind === 'notFound' ? 'unknown' : kind}`)}
      action={<Button label={t('common.retry')} icon="refresh" variant="secondary" onPress={onRetry} />}
    />
  );
}

export default function ProductScreen() {
  const { barcode } = useLocalSearchParams<{ barcode: string }>();
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const query = useProduct(barcode);
  const addToList = useAddToList();

  if (query.isPending) {
    return (
      <View
        style={styles.content}
        accessible
        accessibilityLabel={t('common.loading')}
        accessibilityState={{ busy: true }}
        testID="product-loading"
      >
        <View style={styles.header}>
          <Skeleton width={104} height={104} radius={radius.lg} />
          <View style={[styles.flex, styles.skeletonLines]}>
            <Skeleton height={28} width="85%" />
            <Skeleton height={18} width="55%" />
            <Skeleton height={18} width="35%" />
          </View>
        </View>
        <Skeleton height={190} radius={radius.lg} />
        <Skeleton height={96} radius={radius.lg} />
        <Skeleton height={96} radius={radius.lg} />
      </View>
    );
  }

  if (query.isError) {
    return (
      <ScrollView contentContainerStyle={styles.center}>
        <ErrorView barcode={barcode} error={query.error} onRetry={() => void query.refetch()} />
      </ScrollView>
    );
  }

  const { product } = query.data;
  const name = productName(product, i18n.language) ?? t('product.unnamed');

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ title: name }} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl * 3 }]}>
        {query.data.source === 'cache' ? (
          <View
            style={[styles.notice, { backgroundColor: palette.status.soon.background }]}
            testID="cache-notice"
          >
            <AppText color={palette.status.soon.text}>
              {t('product.fromCache', {
                date: formatDate(toLocalDate(new Date(query.data.fetchedAt)), i18n.language),
              })}
            </AppText>
          </View>
        ) : null}

        <View style={styles.header}>
          {product.imageUrl ? (
            <View style={[styles.imageFrame, elevation(palette)]}>
              <Image
                source={{ uri: product.imageUrl }}
                style={styles.image}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
              />
            </View>
          ) : null}
          <View style={styles.flex}>
            <AppText variant="title" testID="product-name">
              {name}
            </AppText>
            {product.brand ? <AppText muted>{product.brand}</AppText> : null}
            {product.quantity ? <AppText muted>{product.quantity}</AppText> : null}
            <AppText variant="caption" muted>
              {product.barcode}
            </AppText>
          </View>
        </View>

        <Card style={styles.scores}>
          <NutriScoreBadge grade={product.nutriScore} />
          <NovaBadge group={product.novaGroup} />
        </Card>

        <Card>
          <IconTitle icon="alert-octagon-outline" title={t('product.allergens')} />
          <TagList tags={product.allergens} empty={t('product.noAllergens')} />
        </Card>

        <Card>
          <IconTitle icon="flask-outline" title={t('product.additives')} />
          <TagList tags={product.additives} empty={t('product.noAdditives')} />
        </Card>

        <Card>
          <IconTitle
            icon="nutrition"
            title={product.isBeverage ? t('product.nutrientsDrink') : t('product.nutrients')}
          />
          <NutrientTable product={product} />
        </Card>

        <AppText variant="caption" muted style={styles.source}>
          {t('product.source')}
        </AppText>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: palette.surface,
            borderTopColor: palette.hairline,
            paddingBottom: insets.bottom + spacing.md,
          },
        ]}
      >
        <Button
          label={t('product.addToList')}
          icon="cart-plus"
          iconOnly
          variant="secondary"
          loading={addToList.isPending}
          style={styles.footerSecondary}
          testID="product-add-to-list"
          onPress={() =>
            addToList.add({
              name,
              barcode: product.barcode,
              brand: product.brand,
              imageUrl: product.imageUrl,
            })
          }
        />
        <Button
          label={t('product.addToPantry')}
          icon="plus"
          style={styles.footerPrimary}
          testID="add-to-pantry"
          onPress={() =>
            router.push({
              pathname: '/add-item',
              params: {
                barcode: product.barcode,
                name,
                brand: product.brand ?? '',
                imageUrl: product.imageUrl ?? '',
              },
            })
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  content: { padding: spacing.lg, gap: spacing.lg },
  notice: { borderRadius: radius.md, padding: spacing.md },
  header: { flexDirection: 'row', gap: spacing.lg, alignItems: 'flex-start' },
  imageFrame: {
    width: 104,
    height: 104,
    borderRadius: radius.lg,
    backgroundColor: '#FFFFFF',
    padding: spacing.sm,
  },
  image: { width: '100%', height: '100%' },
  skeletonLines: { gap: spacing.sm, paddingTop: spacing.xs },
  scores: { gap: spacing.lg },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: { borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  nutrientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    minHeight: 44,
  },
  level: { borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  source: { textAlign: 'center' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.md,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  // A round icon button beside the main action, so long labels ("Zum Vorrat hinzufügen") still fit.
  footerSecondary: { width: 52, height: 52 },
  footerPrimary: { flex: 1 },
});
