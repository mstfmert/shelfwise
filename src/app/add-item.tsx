import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { useAddItem } from '@/data/queries';
import { useToday } from '@/data/useToday';
import { addDays, toLocalDate, type LocalDate } from '@/domain/dates';
import { MAX_QUANTITY, validateNewItem, type NewPantryItem } from '@/domain/pantry';
import { reportError } from '@/monitoring/sentry';
import { requestNotificationPermission } from '@/notifications/reminderScheduler';
import { useSettingsStore } from '@/state/settingsStore';
import { useToastStore } from '@/state/toastStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { formatDate } from '@/ui/format';
import { MIN_TOUCH_TARGET, radius, spacing, usePalette } from '@/ui/theme';
import { atLocalTime } from '@/domain/dates';

const QUICK_DAYS = [
  { key: 'days3', days: 3 },
  { key: 'week1', days: 7 },
  { key: 'weeks2', days: 14 },
  { key: 'month1', days: 30 },
] as const;

type Params = { barcode?: string; name?: string; brand?: string; imageUrl?: string };

export default function AddItemScreen() {
  const params = useLocalSearchParams<Params>();
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const today = useToday();
  const addItem = useAddItem();
  const showToast = useToastStore((s) => s.show);
  const bumpReminders = useSettingsStore((s) => s.bumpReminders);

  const [name, setName] = useState(params.name ?? '');
  const [quantity, setQuantity] = useState(1);
  const [expiryDate, setExpiryDate] = useState<LocalDate>(() => addDays(today, 7));
  const [showPicker, setShowPicker] = useState(false);
  const [nameError, setNameError] = useState(false);

  const onPicked = (event: DateTimePickerEvent, date?: Date) => {
    setShowPicker(Platform.OS === 'ios');
    if (event.type === 'set' && date) setExpiryDate(toLocalDate(date));
  };

  const save = async () => {
    const item: NewPantryItem = {
      barcode: params.barcode || null,
      name,
      brand: params.brand || null,
      imageUrl: params.imageUrl || null,
      quantity,
      expiryDate,
    };
    const errors = validateNewItem(item);
    if (errors.includes('nameRequired')) {
      setNameError(true);
      AccessibilityInfo.announceForAccessibility(t('addItem.nameRequired'));
      return;
    }
    try {
      await addItem.mutateAsync(item);
    } catch (error) {
      reportError(error, { area: 'add-item' });
      showToast({ message: t('addItem.saveError') });
      return;
    }
    // Ask for notifications in context, right after the first thing worth reminding about.
    if (await requestNotificationPermission().catch(() => false)) bumpReminders();
    showToast({ message: t('addItem.added', { name: name.trim() }) });
    router.dismissAll();
    router.navigate('/pantry');
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.field}>
          <AppText variant="label" nativeID="name-label">
            {t('addItem.name')}
          </AppText>
          <TextInput
            value={name}
            onChangeText={(value) => {
              setName(value);
              if (nameError) setNameError(false);
            }}
            accessibilityLabel={t('addItem.name')}
            aria-labelledby="name-label"
            aria-invalid={nameError}
            autoCapitalize="sentences"
            maxLength={120}
            style={[
              styles.input,
              { color: palette.text, borderColor: nameError ? palette.danger : palette.border },
            ]}
            testID="item-name"
          />
          {nameError ? (
            <AppText color={palette.danger} testID="name-error">
              {t('addItem.nameRequired')}
            </AppText>
          ) : null}
        </View>

        <View style={styles.field}>
          <AppText variant="label">{t('addItem.quantity')}</AppText>
          <View
            style={styles.stepper}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={t('addItem.quantity')}
            accessibilityValue={{
              min: 1,
              max: MAX_QUANTITY,
              now: quantity,
              text: t('addItem.quantityValue', { count: quantity }),
            }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={({ nativeEvent }) => {
              if (nativeEvent.actionName === 'increment') setQuantity((q) => Math.min(MAX_QUANTITY, q + 1));
              if (nativeEvent.actionName === 'decrement') setQuantity((q) => Math.max(1, q - 1));
            }}
          >
            <Button
              label={t('addItem.decrease')}
              icon="minus"
              iconOnly
              variant="secondary"
              compact
              disabled={quantity <= 1}
              onPress={() => setQuantity((q) => Math.max(1, q - 1))}
              testID="quantity-decrease"
            />
            <AppText variant="heading" style={styles.quantity} testID="quantity-value">
              {quantity}
            </AppText>
            <Button
              label={t('addItem.increase')}
              icon="plus"
              iconOnly
              variant="secondary"
              compact
              disabled={quantity >= MAX_QUANTITY}
              onPress={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
              testID="quantity-increase"
            />
          </View>
        </View>

        <View style={styles.field}>
          <AppText variant="label">{t('addItem.expiry')}</AppText>
          <AppText variant="heading" testID="expiry-value">
            {formatDate(expiryDate, i18n.language)}
          </AppText>
          <View style={styles.chips}>
            {QUICK_DAYS.map(({ key, days }) => {
              const value = addDays(today, days);
              return (
                <Chip
                  key={key}
                  label={t(`addItem.quick.${key}`)}
                  accessibilityHint={t('addItem.quickHint')}
                  selected={expiryDate === value}
                  onPress={() => setExpiryDate(value)}
                  testID={`quick-${key}`}
                />
              );
            })}
          </View>
          <Button
            label={t('addItem.pickDate')}
            icon="calendar"
            variant="secondary"
            onPress={() => setShowPicker(true)}
            testID="pick-date"
          />
          {showPicker ? (
            <DateTimePicker
              value={atLocalTime(expiryDate, 12)}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              onChange={onPicked}
            />
          ) : null}
        </View>

        <Button
          label={t('common.save')}
          icon="content-save"
          loading={addItem.isPending}
          onPress={() => void save()}
          testID="save-item"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.xl },
  field: { gap: spacing.sm },
  input: {
    minHeight: MIN_TOUCH_TARGET,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 16,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  quantity: { minWidth: 40, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
