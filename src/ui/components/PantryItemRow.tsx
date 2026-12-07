import { MaterialCommunityIcons } from '@expo/vector-icons';
import { memo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import ReanimatedSwipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  useAnimatedStyle,
  type SharedValue,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';

import type { LocalDate } from '@/domain/dates';
import { daysUntilExpiry, getExpiryStatus } from '@/domain/expiry';
import type { ItemOutcome, PantryItem } from '@/domain/pantry';

import { expiryText, formatDate } from '../format';
import { haptics } from '../haptics';
import { elevation, radius, spacing, usePalette } from '../theme';
import { AppText } from './AppText';
import type { IconName } from './Button';
import { DaysBadge } from './DaysBadge';
import { ExpiryPill } from './ExpiryPill';
import { LOCATION_ICONS, Thumbnail } from './Thumbnail';

interface PantryItemRowProps {
  item: PantryItem;
  today: LocalDate;
  onResolve: (item: PantryItem, outcome: ItemOutcome) => void;
  onOpen: (item: PantryItem) => void;
  onDelete: (item: PantryItem) => void;
}

const SWIPE_ACTION_WIDTH = 112;
const SWIPE_THRESHOLD = 72;

function SwipeAction({
  progress,
  side,
  label,
  icon,
  color,
  textColor,
}: {
  progress: SharedValue<number>;
  side: 'left' | 'right';
  label: string;
  icon: IconName;
  color: string;
  textColor: string;
}) {
  // Only the side being swiped is painted: both action panels fill the row and overlap.
  const fill = useAnimatedStyle(() => ({ opacity: progress.value > 0 ? 1 : 0 }));
  const content = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.4, 1], [0, 0.6, 1], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.7, 1], Extrapolation.CLAMP) }],
  }));
  return (
    // The panel keeps a fixed width, which is how far the row opens; the colour
    // behind it reaches across the whole row.
    <View style={styles.swipeAction} importantForAccessibility="no-hide-descendants">
      <Animated.View
        style={[
          styles.swipeFill,
          side === 'left' ? { left: 0 } : { right: 0 },
          { backgroundColor: color },
          fill,
        ]}
      />
      <Animated.View style={[styles.swipeContent, content]}>
        <MaterialCommunityIcons name={icon} size={24} color={textColor} />
        <AppText variant="label" color={textColor}>
          {label}
        </AppText>
      </Animated.View>
    </View>
  );
}

/**
 * One pantry item. Swipe right for "used", left for "wasted", tap for details.
 * Screen readers hear a single summary and get the same choices as custom
 * actions, so nothing depends on the swipe gesture.
 */
export const PantryItemRow = memo(function PantryItemRow({
  item,
  today,
  onResolve,
  onOpen,
  onDelete,
}: PantryItemRowProps) {
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const swipeable = useRef<SwipeableMethods>(null);
  const days = daysUntilExpiry(item.expiryDate, today);
  const status = getExpiryStatus(item.expiryDate, today);
  const expiry = expiryText(t, days);
  const location = t(`locations.${item.location}`);

  const onAccessibilityAction = ({ nativeEvent }: AccessibilityActionEvent) => {
    if (nativeEvent.actionName === 'markUsed') onResolve(item, 'used');
    if (nativeEvent.actionName === 'markWasted') onResolve(item, 'wasted');
    if (nativeEvent.actionName === 'edit') onOpen(item);
    if (nativeEvent.actionName === 'delete') onDelete(item);
  };

  // Acts as soon as the finger lets go past the threshold, not after the row settles.
  const onSwipeableWillOpen = (direction: SwipeDirection) => {
    // RIGHT: the row moved right and uncovered the "used" action on its left.
    const outcome: ItemOutcome = direction === SwipeDirection.RIGHT ? 'used' : 'wasted';
    if (outcome === 'used') haptics.success();
    else haptics.warning();
    swipeable.current?.close();
    onResolve(item, outcome);
  };

  return (
    <View style={[styles.shadow, elevation(palette)]}>
      <ReanimatedSwipeable
        ref={swipeable}
        friction={1.6}
        leftThreshold={SWIPE_THRESHOLD}
        rightThreshold={SWIPE_THRESHOLD}
        overshootFriction={8}
        containerStyle={[styles.container, { backgroundColor: palette.surface }]}
        renderLeftActions={(progress) => (
          <SwipeAction
            progress={progress}
            side="left"
            label={t('pantry.swipeUsed')}
            icon="check-circle"
            color={palette.swipe.used}
            textColor={palette.swipe.text}
          />
        )}
        renderRightActions={(progress) => (
          <SwipeAction
            progress={progress}
            side="right"
            label={t('pantry.swipeWasted')}
            icon="delete-variant"
            color={palette.swipe.wasted}
            textColor={palette.swipe.text}
          />
        )}
        onSwipeableWillOpen={onSwipeableWillOpen}
        testID={`swipe-${item.id}`}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('pantry.itemLabel', {
            name: item.name,
            quantity: item.quantity,
            location,
            expiry: `${expiry} (${formatDate(item.expiryDate, i18n.language)})`,
          })}
          accessibilityHint={t('pantry.openHint')}
          accessibilityActions={[
            { name: 'markUsed', label: t('pantry.markUsed') },
            { name: 'markWasted', label: t('pantry.markWasted') },
            { name: 'edit', label: t('common.edit') },
            { name: 'delete', label: t('common.delete') },
          ]}
          onAccessibilityAction={onAccessibilityAction}
          onPress={() => onOpen(item)}
          onLongPress={() => {
            haptics.impact();
            onOpen(item);
          }}
          style={({ pressed }) => [
            styles.row,
            { backgroundColor: pressed ? palette.surfaceMuted : palette.surface },
          ]}
          testID={`pantry-item-${item.id}`}
        >
          <Thumbnail uri={item.imageUrl} location={item.location} />
          <View style={styles.text}>
            <AppText variant="bodyStrong" numberOfLines={2}>
              {item.name}
              {item.quantity > 1 ? (
                <AppText
                  variant="body"
                  muted
                >{`  ${t('pantry.quantity', { count: item.quantity })}`}</AppText>
              ) : null}
            </AppText>
            <View style={styles.meta}>
              <MaterialCommunityIcons
                name={LOCATION_ICONS[item.location]}
                size={14}
                color={palette.textMuted}
                importantForAccessibility="no"
              />
              <AppText variant="caption" muted numberOfLines={1} style={styles.metaText}>
                {item.brand ? `${location} · ${item.brand}` : location}
              </AppText>
            </View>
            <ExpiryPill status={status} label={expiry} />
          </View>
          <DaysBadge days={days} status={status} />
        </Pressable>
      </ReanimatedSwipeable>
    </View>
  );
});

const styles = StyleSheet.create({
  shadow: { borderRadius: radius.lg },
  container: { borderRadius: radius.lg, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    paddingRight: spacing.lg,
  },
  text: { flex: 1, gap: 6 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  metaText: { flexShrink: 1 },
  swipeAction: { width: SWIPE_ACTION_WIDTH, alignItems: 'center', justifyContent: 'center' },
  swipeFill: { position: 'absolute', top: 0, bottom: 0, width: 2000 },
  swipeContent: { alignItems: 'center', gap: 2 },
});
