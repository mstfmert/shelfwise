import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAddItem, useItem, useUpdateItem } from '@/data/queries';
import { useToday } from '@/data/useToday';
import { addDays, atLocalTime, toLocalDate, type LocalDate } from '@/domain/dates';
import { parsePrice, priceToInput } from '@/domain/money';
import {
  DEFAULT_LOCATION,
  MAX_QUANTITY,
  STORAGE_LOCATIONS,
  validateNewItem,
  type NewPantryItem,
  type PantryItem,
  type StorageLocation,
} from '@/domain/pantry';
import { reportError } from '@/monitoring/sentry';
import { requestNotificationPermission } from '@/notifications/reminderScheduler';
import { canReadText } from '@/ocr/readText';
import { useDateScanStore } from '@/state/dateScanStore';
import { useSettingsStore } from '@/state/settingsStore';
import { useToastStore } from '@/state/toastStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { Chip } from '@/ui/components/Chip';
import { SegmentedControl } from '@/ui/components/SegmentedControl';
import { Stepper } from '@/ui/components/Stepper';
import { LOCATION_ICONS, Thumbnail } from '@/ui/components/Thumbnail';
import { decimalSeparator, formatDate } from '@/ui/format';
import { haptics } from '@/ui/haptics';
import { MIN_TOUCH_TARGET, radius, spacing, typography, usePalette } from '@/ui/theme';

const QUICK_DAYS = [
  { key: 'days3', days: 3 },
  { key: 'week1', days: 7 },
  { key: 'weeks2', days: 14 },
  { key: 'month1', days: 30 },
] as const;
const FREEZER_QUICK = { key: 'months3', days: 90 } as const;

type Params = { id?: string; barcode?: string; name?: string; brand?: string; imageUrl?: string };

/** Adds a new item, or edits one when opened with `id`. */
export default function AddItemScreen() {
  const params = useLocalSearchParams<Params>();
  const editId = params.id ? Number(params.id) : null;
  const { t } = useTranslation();
  const palette = usePalette();
  const existing = useItem(editId ?? -1);

  if (editId !== null && existing.isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={palette.primary} accessibilityLabel={t('common.loading')} />
      </View>
    );
  }
  const item = editId === null ? null : (existing.data ?? null);
  return <ItemForm key={item?.id ?? 'new'} item={item} params={params} />;
}

function ItemForm({ item, params }: { item: PantryItem | null; params: Params }) {
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const addItem = useAddItem();
  const updateItem = useUpdateItem();
  const showToast = useToastStore((s) => s.show);
  const bumpReminders = useSettingsStore((s) => s.bumpReminders);

  const [name, setName] = useState(item?.name ?? params.name ?? '');
  const [quantity, setQuantity] = useState(item?.quantity ?? 1);
  const [expiryDate, setExpiryDate] = useState<LocalDate>(() => item?.expiryDate ?? addDays(today, 7));
  const [location, setLocation] = useState<StorageLocation>(item?.location ?? DEFAULT_LOCATION);
  const [showPicker, setShowPicker] = useState(false);
  const [nameError, setNameError] = useState(false);
  const separator = decimalSeparator(i18n.language);
  const [priceText, setPriceText] = useState(() => priceToInput(item?.priceCents ?? null, separator));
  const [priceError, setPriceError] = useState(false);
  const priceExample = `2${separator}49`;
  // A date picked on the date scanner comes back through the store.
  useEffect(
    () =>
      useDateScanStore.subscribe(({ picked, clear }) => {
        if (!picked) return;
        setExpiryDate(picked);
        clear();
        AccessibilityInfo.announceForAccessibility(
          t('addItem.expiryRead', { date: formatDate(picked, i18n.language) }),
        );
      }),
    [t, i18n.language],
  );

  const onPicked = (event: DateTimePickerEvent, date?: Date) => {
    setShowPicker(Platform.OS === 'ios');
    if (event.type === 'set' && date) setExpiryDate(toLocalDate(date));
  };

  const quickChoices = location === 'freezer' ? [...QUICK_DAYS.slice(1), FREEZER_QUICK] : QUICK_DAYS;
  const saving = addItem.isPending || updateItem.isPending;

  const save = async () => {
    if (validateNewItem({ name, quantity }).includes('nameRequired')) {
      setNameError(true);
      haptics.warning();
      AccessibilityInfo.announceForAccessibility(t('addItem.nameRequired'));
      return;
    }
    const priceCents = parsePrice(priceText);
    if (priceCents === 'invalid') {
      setPriceError(true);
      haptics.warning();
      AccessibilityInfo.announceForAccessibility(t('addItem.priceInvalid', { example: priceExample }));
      return;
    }
    try {
      if (item) {
        await updateItem.mutateAsync({
          id: item.id,
          changes: { name, quantity, expiryDate, location, priceCents },
        });
      } else {
        const newItem: NewPantryItem = {
          barcode: params.barcode || null,
          name,
          brand: params.brand || null,
          imageUrl: params.imageUrl || null,
          quantity,
          expiryDate,
          location,
          priceCents,
        };
        await addItem.mutateAsync(newItem);
      }
    } catch (error) {
      reportError(error, { area: 'add-item' });
      showToast({ message: t('addItem.saveError') });
      return;
    }
    haptics.success();
    if (item) {
      showToast({ message: t('addItem.updated') });
      router.back();
      return;
    }
    // Ask for notifications in context, right after the first thing worth reminding about.
    if (await requestNotificationPermission().catch(() => false)) bumpReminders();
    showToast({ message: t('addItem.added', { name: name.trim() }) });
    router.dismissAll();
    router.navigate('/pantry');
  };

  const imageUrl = item ? item.imageUrl : params.imageUrl || null;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {item ? <Stack.Screen options={{ title: t('addItem.editTitle') }} /> : null}
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.nameRow}>
          <Thumbnail uri={imageUrl} location={location} size={64} />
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
                {
                  color: palette.text,
                  backgroundColor: palette.surface,
                  borderColor: nameError ? palette.danger : palette.border,
                },
              ]}
              testID="item-name"
            />
            {nameError ? (
              <AppText color={palette.danger} testID="name-error">
                {t('addItem.nameRequired')}
              </AppText>
            ) : null}
          </View>
        </View>

        <Card style={styles.card}>
          <AppText variant="label">{t('locations.label')}</AppText>
          <SegmentedControl
            segments={STORAGE_LOCATIONS.map((value) => ({
              value,
              label: t(`locations.${value}`),
              icon: LOCATION_ICONS[value],
            }))}
            value={location}
            onChange={setLocation}
            accessibilityLabel={t('locations.label')}
            testIDPrefix="item-location"
          />
          {location === 'freezer' ? (
            <AppText variant="caption" muted testID="freezer-hint">
              {t('addItem.freezerHint')}
            </AppText>
          ) : null}
        </Card>

        <Card style={styles.card}>
          <AppText variant="label">{t('addItem.quantity')}</AppText>
          <Stepper
            value={quantity}
            min={1}
            max={MAX_QUANTITY}
            onChange={setQuantity}
            label={t('addItem.quantity')}
            testIDPrefix="quantity"
          />
        </Card>

        <Card style={styles.card}>
          <AppText variant="label" nativeID="price-label">
            {t('addItem.price')}
          </AppText>
          <TextInput
            value={priceText}
            onChangeText={(value) => {
              setPriceText(value);
              if (priceError) setPriceError(false);
            }}
            placeholder={t('addItem.pricePlaceholder', { example: priceExample })}
            placeholderTextColor={palette.textMuted}
            keyboardType="decimal-pad"
            accessibilityLabel={t('addItem.price')}
            accessibilityHint={t('addItem.priceHint')}
            aria-labelledby="price-label"
            aria-invalid={priceError}
            maxLength={12}
            style={[
              styles.input,
              {
                color: palette.text,
                backgroundColor: palette.surface,
                borderColor: priceError ? palette.danger : palette.border,
              },
            ]}
            testID="item-price"
          />
          <AppText
            variant="caption"
            color={priceError ? palette.danger : palette.textMuted}
            testID={priceError ? 'price-error' : undefined}
          >
            {priceError ? t('addItem.priceInvalid', { example: priceExample }) : t('addItem.priceHint')}
          </AppText>
        </Card>

        <Card style={styles.card}>
          <AppText variant="label">{t('addItem.expiry')}</AppText>
          <AppText variant="title" testID="expiry-value">
            {formatDate(expiryDate, i18n.language)}
          </AppText>
          <View style={styles.chips}>
            {quickChoices.map(({ key, days }) => {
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
          <View style={styles.dateButtons}>
            <Button
              label={t('addItem.pickDate')}
              icon="calendar-month-outline"
              variant="tonal"
              onPress={() => setShowPicker(true)}
              testID="pick-date"
            />
            {canReadText ? (
              <Button
                label={t('addItem.scanDate')}
                icon="text-recognition"
                variant="secondary"
                accessibilityHint={t('addItem.scanDateHint')}
                onPress={() => router.push('/scan-date')}
                testID="scan-date"
              />
            ) : null}
          </View>
          {showPicker ? (
            <DateTimePicker
              value={atLocalTime(expiryDate, 12)}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              onChange={onPicked}
            />
          ) : null}
        </Card>

        <Button
          label={t('common.save')}
          icon="check"
          loading={saving}
          onPress={() => void save()}
          testID="save-item"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.lg },
  nameRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  field: { flex: 1, gap: spacing.sm },
  card: { gap: spacing.md },
  input: {
    ...typography.body,
    minHeight: MIN_TOUCH_TARGET + 4,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  dateButtons: { gap: spacing.sm },
});
