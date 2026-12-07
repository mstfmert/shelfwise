import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStockUp } from '@/data/queries';
import { useToday } from '@/data/useToday';
import { addDays, type LocalDate } from '@/domain/dates';
import { MAX_QUANTITY, STORAGE_LOCATIONS } from '@/domain/pantry';
import { reportError } from '@/monitoring/sentry';
import { requestNotificationPermission } from '@/notifications/reminderScheduler';
import { useBatchStore, type BatchDraft } from '@/state/batchStore';
import { useSettingsStore } from '@/state/settingsStore';
import { useToastStore } from '@/state/toastStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { Chip } from '@/ui/components/Chip';
import { SegmentedControl } from '@/ui/components/SegmentedControl';
import { StateView } from '@/ui/components/StateView';
import { Stepper } from '@/ui/components/Stepper';
import { LOCATION_ICONS, Thumbnail } from '@/ui/components/Thumbnail';
import { formatDate } from '@/ui/format';
import { haptics } from '@/ui/haptics';
import { MIN_TOUCH_TARGET, radius, spacing, typography, usePalette } from '@/ui/theme';

const QUICK_DAYS = [
  { key: 'days3', days: 3 },
  { key: 'week1', days: 7 },
  { key: 'weeks2', days: 14 },
  { key: 'month1', days: 30 },
] as const;
const FREEZER_DAYS = [...QUICK_DAYS.slice(1), { key: 'months3', days: 90 }] as const;

const layout = LinearTransition.springify().damping(18).reduceMotion(ReduceMotion.System);

function DraftCard({
  draft,
  index,
  today,
  showNameError,
}: {
  draft: BatchDraft;
  index: number;
  today: LocalDate;
  showNameError: boolean;
}) {
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const update = useBatchStore((s) => s.update);
  const remove = useBatchStore((s) => s.remove);
  const missingName = showNameError && draft.name.trim().length === 0;
  const choices = draft.location === 'freezer' ? FREEZER_DAYS : QUICK_DAYS;
  const label = draft.name.trim() || draft.barcode || t('batch.unnamed');

  return (
    <Animated.View
      layout={layout}
      entering={FadeIn.reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.reduceMotion(ReduceMotion.System)}
    >
      <Card style={styles.card} testID={`batch-draft-${index}`}>
        <View style={styles.top}>
          <Thumbnail uri={draft.imageUrl} location={draft.location} size={52} />
          <View style={styles.nameField}>
            <TextInput
              value={draft.name}
              onChangeText={(name) => update(draft.key, { name })}
              placeholder={t('batch.namePlaceholder')}
              placeholderTextColor={palette.textMuted}
              selectionColor={palette.primary}
              accessibilityLabel={t('batch.nameLabel', { index: index + 1 })}
              aria-invalid={missingName}
              maxLength={120}
              style={[
                styles.input,
                {
                  color: palette.text,
                  backgroundColor: palette.surfaceMuted,
                  borderColor: missingName ? palette.danger : 'transparent',
                },
              ]}
              testID={`batch-name-${index}`}
            />
            {draft.barcode && !draft.name.trim() ? (
              <AppText variant="caption" muted>
                {draft.barcode}
              </AppText>
            ) : null}
            {missingName ? (
              <AppText variant="caption" color={palette.danger}>
                {t('addItem.nameRequired')}
              </AppText>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('batch.remove', { name: label })}
            onPress={() => remove(draft.key)}
            style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
            testID={`batch-remove-${index}`}
          >
            <MaterialCommunityIcons
              name="close"
              size={20}
              color={palette.textMuted}
              importantForAccessibility="no"
            />
          </Pressable>
        </View>

        <SegmentedControl
          segments={STORAGE_LOCATIONS.map((value) => ({
            value,
            label: t(`locations.${value}`),
            icon: LOCATION_ICONS[value],
          }))}
          value={draft.location}
          onChange={(location) => update(draft.key, { location })}
          accessibilityLabel={t('locations.label')}
          testIDPrefix={`batch-location-${index}`}
        />

        <View style={styles.expiry}>
          <AppText variant="label" testID={`batch-expiry-${index}`}>
            {t('batch.expiry', { date: formatDate(draft.expiryDate, i18n.language) })}
          </AppText>
          <View style={styles.chips}>
            {choices.map(({ key, days }) => {
              const value = addDays(today, days);
              return (
                <Chip
                  key={key}
                  label={t(`addItem.quick.${key}`)}
                  selected={draft.expiryDate === value}
                  onPress={() => update(draft.key, { expiryDate: value })}
                  testID={`batch-quick-${index}-${key}`}
                />
              );
            })}
          </View>
        </View>

        <View style={styles.quantity}>
          <AppText variant="label">{t('addItem.quantity')}</AppText>
          <Stepper
            value={draft.quantity}
            min={1}
            max={MAX_QUANTITY}
            onChange={(quantity) => update(draft.key, { quantity })}
            label={t('batch.quantityLabel', { name: label })}
            testIDPrefix={`batch-quantity-${index}`}
          />
        </View>
      </Card>
    </Animated.View>
  );
}

/** Reviews a batch (scanned products or the shopping cart) and adds it to the pantry in one go. */
export default function BatchScreen() {
  const { t } = useTranslation();
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const drafts = useBatchStore((s) => s.drafts);
  const clear = useBatchStore((s) => s.clear);
  const stockUp = useStockUp();
  const showToast = useToastStore((s) => s.show);
  const bumpReminders = useSettingsStore((s) => s.bumpReminders);
  const [showNameErrors, setShowNameErrors] = useState(false);

  const save = async () => {
    if (drafts.some((draft) => draft.name.trim().length === 0)) {
      setShowNameErrors(true);
      haptics.warning();
      AccessibilityInfo.announceForAccessibility(t('batch.missingNames'));
      showToast({ message: t('batch.missingNames') });
      return;
    }
    const count = drafts.length;
    try {
      await stockUp.mutateAsync(
        drafts.map((draft) => ({
          barcode: draft.barcode,
          name: draft.name,
          brand: draft.brand,
          imageUrl: draft.imageUrl,
          quantity: draft.quantity,
          expiryDate: draft.expiryDate,
          location: draft.location,
          shoppingItemId: draft.shoppingItemId,
        })),
      );
    } catch (error) {
      reportError(error, { area: 'batch' });
      showToast({ message: t('addItem.saveError') });
      return;
    }
    haptics.success();
    clear();
    if (await requestNotificationPermission().catch(() => false)) bumpReminders();
    showToast({ message: t('batch.added', { count }) });
    router.dismissAll();
    router.navigate('/pantry');
  };

  if (drafts.length === 0) {
    return (
      <StateView
        icon="tray-arrow-down"
        title={t('batch.empty')}
        body={t('batch.emptyBody')}
        testID="batch-empty"
        action={<Button label={t('common.close')} variant="secondary" onPress={() => router.back()} />}
      />
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 120 }]}
        keyboardShouldPersistTaps="handled"
        testID="batch-screen"
      >
        <AppText muted>{t('batch.hint')}</AppText>
        {drafts.map((draft, index) => (
          <DraftCard
            key={draft.key}
            draft={draft}
            index={index}
            today={today}
            showNameError={showNameErrors}
          />
        ))}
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
          label={t('batch.addAll', { count: drafts.length })}
          icon="tray-arrow-down"
          loading={stockUp.isPending}
          onPress={() => void save()}
          testID="batch-add-all"
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg },
  card: { gap: spacing.lg },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  nameField: { flex: 1, gap: spacing.xs },
  input: {
    ...typography.bodyStrong,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
  },
  remove: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  pressed: { opacity: 0.7 },
  expiry: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  quantity: { gap: spacing.sm },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.md,
    borderTopWidth: 1,
  },
});
