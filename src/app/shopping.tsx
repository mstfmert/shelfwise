import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  useAddToShoppingList,
  useRemoveShoppingItem,
  useRestoreShoppingItem,
  useSetShoppingChecked,
  useShoppingList,
} from '@/data/queries';
import { useToday } from '@/data/useToday';
import type { ShoppingItem } from '@/domain/shopping';
import { useBatchStore } from '@/state/batchStore';
import { useToastStore } from '@/state/toastStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { SectionHeader } from '@/ui/components/SectionHeader';
import { StateView } from '@/ui/components/StateView';
import { Thumbnail } from '@/ui/components/Thumbnail';
import { haptics } from '@/ui/haptics';
import { MIN_TOUCH_TARGET, radius, spacing, typography, usePalette } from '@/ui/theme';

const layout = LinearTransition.springify().damping(18).reduceMotion(ReduceMotion.System);

function ShoppingRow({ item }: { item: ShoppingItem }) {
  const { t } = useTranslation();
  const palette = usePalette();
  const setChecked = useSetShoppingChecked();
  const removeItem = useRemoveShoppingItem();
  const restoreItem = useRestoreShoppingItem();
  const showToast = useToastStore((s) => s.show);
  const quantity = item.quantity > 1 ? t('pantry.quantity', { count: item.quantity }) : null;

  const toggle = () => {
    haptics.selection();
    setChecked.mutate({ id: item.id, checked: !item.checked });
  };
  const remove = () => {
    removeItem.mutate(item.id, {
      onSuccess: () =>
        showToast({
          message: t('shopping.removed', { name: item.name }),
          actionLabel: t('common.undo'),
          onAction: () => restoreItem.mutate(item),
        }),
    });
  };

  return (
    <Animated.View
      layout={layout}
      entering={FadeIn.reduceMotion(ReduceMotion.System)}
      style={[styles.row, { backgroundColor: palette.surface, borderColor: palette.hairline }]}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.checked }}
        accessibilityLabel={quantity ? `${item.name}, ${quantity}` : item.name}
        accessibilityHint={t('shopping.checkHint')}
        onPress={toggle}
        style={({ pressed }) => [styles.rowMain, pressed && styles.pressed]}
        testID={`shopping-item-${item.id}`}
      >
        <MaterialCommunityIcons
          name={item.checked ? 'check-circle' : 'checkbox-blank-circle-outline'}
          size={26}
          color={item.checked ? palette.primary : palette.border}
          importantForAccessibility="no"
        />
        {item.imageUrl ? <Thumbnail uri={item.imageUrl} location="pantry" size={40} /> : null}
        <View style={styles.rowText}>
          <AppText
            variant="bodyStrong"
            numberOfLines={2}
            color={item.checked ? palette.textMuted : palette.text}
            style={item.checked ? styles.struck : undefined}
          >
            {item.name}
          </AppText>
          {item.brand ? (
            <AppText variant="caption" muted numberOfLines={1}>
              {item.brand}
            </AppText>
          ) : null}
        </View>
        {quantity ? (
          <AppText variant="bodyStrong" muted>
            {quantity}
          </AppText>
        ) : null}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('shopping.remove', { name: item.name })}
        onPress={remove}
        hitSlop={4}
        style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
        testID={`shopping-remove-${item.id}`}
      >
        <MaterialCommunityIcons
          name="close"
          size={20}
          color={palette.textMuted}
          importantForAccessibility="no"
        />
      </Pressable>
    </Animated.View>
  );
}

export default function ShoppingScreen() {
  const { t } = useTranslation();
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { data: items = [], isPending } = useShoppingList();
  const addItem = useAddToShoppingList();
  const replaceBatch = useBatchStore((s) => s.replace);
  const [name, setName] = useState('');

  const toBuy = items.filter((item) => !item.checked);
  const inCart = items.filter((item) => item.checked);

  const add = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    addItem.mutate(
      { name: trimmed },
      {
        onSuccess: () => {
          haptics.impact();
          setName('');
          AccessibilityInfo.announceForAccessibility(t('shopping.added', { name: trimmed }));
        },
      },
    );
  };

  const putAway = () => {
    replaceBatch(
      inCart.map((item) => ({
        name: item.name,
        barcode: item.barcode,
        brand: item.brand,
        imageUrl: item.imageUrl,
        quantity: item.quantity,
        shoppingItemId: item.id,
      })),
      today,
    );
    router.push('/batch');
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + (inCart.length > 0 ? 120 : spacing.xl) },
        ]}
        keyboardShouldPersistTaps="handled"
        testID="shopping-screen"
      >
        <Card style={styles.addRow}>
          <TextInput
            value={name}
            onChangeText={setName}
            onSubmitEditing={add}
            placeholder={t('shopping.addPlaceholder')}
            placeholderTextColor={palette.textMuted}
            selectionColor={palette.primary}
            returnKeyType="done"
            submitBehavior="submit"
            autoCapitalize="sentences"
            maxLength={120}
            accessibilityLabel={t('shopping.addLabel')}
            style={[styles.input, { color: palette.text, backgroundColor: palette.surfaceMuted }]}
            testID="shopping-input"
          />
          <Button
            label={t('shopping.add')}
            icon="plus"
            iconOnly
            disabled={name.trim().length === 0}
            onPress={add}
            testID="shopping-add"
          />
        </Card>

        {isPending ? (
          <ActivityIndicator color={palette.primary} accessibilityLabel={t('common.loading')} />
        ) : items.length === 0 ? (
          <StateView
            icon="cart-outline"
            title={t('shopping.empty')}
            body={t('shopping.emptyBody')}
            testID="shopping-empty"
          />
        ) : (
          <>
            {toBuy.length > 0 ? (
              <View style={styles.section}>
                <SectionHeader title={t('shopping.toBuy', { count: toBuy.length })} />
                {toBuy.map((item) => (
                  <ShoppingRow key={item.id} item={item} />
                ))}
              </View>
            ) : null}
            {inCart.length > 0 ? (
              <View style={styles.section}>
                <SectionHeader title={t('shopping.inCart', { count: inCart.length })} />
                {inCart.map((item) => (
                  <ShoppingRow key={item.id} item={item} />
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      {inCart.length > 0 ? (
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
            label={t('shopping.putAway', { count: inCart.length })}
            accessibilityHint={t('shopping.putAwayHint')}
            icon="fridge-outline"
            onPress={putAway}
            testID="shopping-put-away"
          />
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.xl },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm },
  input: {
    ...typography.body,
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  section: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingRight: spacing.xs,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MIN_TOUCH_TARGET + 8,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.md,
  },
  rowText: { flex: 1, gap: 2 },
  struck: { textDecorationLine: 'line-through' },
  remove: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  pressed: { opacity: 0.7 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.md,
    borderTopWidth: 1,
  },
});
