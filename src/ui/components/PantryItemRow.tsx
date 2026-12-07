import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';

import type { LocalDate } from '@/domain/dates';
import { daysUntilExpiry, getExpiryStatus } from '@/domain/expiry';
import type { ItemOutcome, PantryItem } from '@/domain/pantry';

import { expiryText, formatDate } from '../format';
import { radius, spacing, usePalette } from '../theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { ExpiryPill } from './ExpiryPill';

interface PantryItemRowProps {
  item: PantryItem;
  today: LocalDate;
  onResolve: (item: PantryItem, outcome: ItemOutcome) => void;
  onDelete: (item: PantryItem) => void;
}

/**
 * One pantry item. Screen readers hear a single summary and get "used",
 * "wasted" and "delete" as actions on the row, so they do not have to swipe
 * through every button of every item.
 */
export const PantryItemRow = memo(function PantryItemRow({
  item,
  today,
  onResolve,
  onDelete,
}: PantryItemRowProps) {
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const status = getExpiryStatus(item.expiryDate, today);
  const expiry = expiryText(t, daysUntilExpiry(item.expiryDate, today));

  const onAccessibilityAction = ({ nativeEvent }: AccessibilityActionEvent) => {
    if (nativeEvent.actionName === 'markUsed') onResolve(item, 'used');
    if (nativeEvent.actionName === 'markWasted') onResolve(item, 'wasted');
    if (nativeEvent.actionName === 'delete') onDelete(item);
  };

  return (
    <Card testID={`pantry-item-${item.id}`}>
      <View
        accessible
        accessibilityLabel={t('pantry.itemLabel', {
          name: item.name,
          quantity: item.quantity,
          expiry: `${expiry} (${formatDate(item.expiryDate, i18n.language)})`,
        })}
        accessibilityActions={[
          { name: 'markUsed', label: t('pantry.markUsed') },
          { name: 'markWasted', label: t('pantry.markWasted') },
          { name: 'delete', label: t('common.delete') },
        ]}
        onAccessibilityAction={onAccessibilityAction}
        style={styles.header}
      >
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.image} accessibilityIgnoresInvertColors />
        ) : (
          <View style={[styles.image, { backgroundColor: palette.surfaceMuted }]} />
        )}
        <View style={styles.text}>
          <AppText variant="bodyStrong" numberOfLines={2}>
            {item.name}
            {item.quantity > 1 ? (
              <AppText muted>{`  ${t('pantry.quantity', { count: item.quantity })}`}</AppText>
            ) : null}
          </AppText>
          {item.brand ? (
            <AppText variant="caption" muted numberOfLines={1}>
              {item.brand}
            </AppText>
          ) : null}
          <ExpiryPill status={status} label={expiry} />
          <AppText variant="caption" muted>
            {formatDate(item.expiryDate, i18n.language)}
          </AppText>
        </View>
      </View>
      <View style={styles.actions} importantForAccessibility="no-hide-descendants">
        <Button
          label={t('pantry.markUsed')}
          icon="check"
          variant="secondary"
          compact
          onPress={() => onResolve(item, 'used')}
          style={styles.action}
          testID={`mark-used-${item.id}`}
        />
        <Button
          label={t('pantry.markWasted')}
          icon="delete-variant"
          variant="secondary"
          compact
          onPress={() => onResolve(item, 'wasted')}
          style={styles.action}
          testID={`mark-wasted-${item.id}`}
        />
        <Button
          label={t('common.delete')}
          icon="close"
          variant="ghost"
          compact
          onPress={() => onDelete(item)}
          testID={`delete-${item.id}`}
        />
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  header: { flexDirection: 'row', gap: spacing.md },
  image: { width: 56, height: 56, borderRadius: radius.sm },
  text: { flex: 1, gap: spacing.xs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  action: { flexGrow: 1 },
});
