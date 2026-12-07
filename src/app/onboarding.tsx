import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useSettingsStore } from '@/state/settingsStore';
import { AppText } from '@/ui/components/AppText';
import { Button, type IconName } from '@/ui/components/Button';
import { radius, spacing, usePalette } from '@/ui/theme';

const PAGES = [
  { key: 'scan', icon: 'barcode-scan', badge: 'calendar-check' },
  { key: 'remind', icon: 'bell-ring-outline', badge: 'leaf' },
  { key: 'shop', icon: 'cart-outline', badge: 'fridge-outline' },
] as const satisfies readonly { key: string; icon: IconName; badge: IconName }[];

function Illustration({ icon, badge }: { icon: IconName; badge: IconName }) {
  const palette = usePalette();
  return (
    <View style={styles.art} importantForAccessibility="no-hide-descendants">
      <Svg style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="onboarding" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={palette.hero.from} />
            <Stop offset="1" stopColor={palette.hero.to} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" rx={radius.xl} fill="url(#onboarding)" />
      </Svg>
      <View style={[styles.ring, { borderColor: palette.hero.track }]} />
      <View style={[styles.disc, { backgroundColor: palette.hero.track }]}>
        <MaterialCommunityIcons name={icon} size={72} color={palette.hero.text} />
      </View>
      <View style={[styles.badge, { backgroundColor: palette.hero.text }]}>
        <MaterialCommunityIcons name={badge} size={28} color={palette.hero.to} />
      </View>
    </View>
  );
}

/** A short introduction on first launch: three pages, skippable at any time. */
export default function OnboardingScreen() {
  const { t } = useTranslation();
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const finish = useSettingsStore((s) => s.finishOnboarding);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const last = page === PAGES.length - 1;

  const goTo = (index: number) => {
    scrollRef.current?.scrollTo({ x: index * width, animated: true });
    setPage(index);
    const target = PAGES[index];
    if (target) AccessibilityInfo.announceForAccessibility(t(`onboarding.${target.key}Title`));
  };

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1));
    setPage(Math.min(Math.max(index, 0), PAGES.length - 1));
  };

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: palette.background, paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
      testID="onboarding-screen"
    >
      <View style={styles.top}>
        {last ? null : (
          <Pressable
            accessibilityRole="button"
            onPress={finish}
            hitSlop={8}
            style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
            testID="onboarding-skip"
          >
            <AppText variant="label" color={palette.primary}>
              {t('onboarding.skip')}
            </AppText>
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        style={styles.flex}
      >
        {PAGES.map(({ key, icon, badge }, index) => (
          <View
            key={key}
            style={[styles.page, { width }]}
            accessibilityElementsHidden={index !== page}
            importantForAccessibility={index === page ? 'auto' : 'no-hide-descendants'}
            testID={`onboarding-page-${key}`}
          >
            <Animated.View entering={FadeIn.duration(500).reduceMotion(ReduceMotion.System)}>
              <Illustration icon={icon} badge={badge} />
            </Animated.View>
            <View style={styles.text}>
              <AppText variant="display" style={styles.center} accessibilityRole="header">
                {t(`onboarding.${key}Title`)}
              </AppText>
              <AppText muted style={styles.center}>
                {t(`onboarding.${key}Body`)}
              </AppText>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.bottom}>
        <View
          style={styles.dots}
          accessible
          accessibilityLabel={t('onboarding.progress', { current: page + 1, total: PAGES.length })}
        >
          {PAGES.map(({ key }, index) => (
            <View
              key={key}
              style={[
                styles.dot,
                index === page
                  ? [styles.dotActive, { backgroundColor: palette.primary }]
                  : { backgroundColor: palette.border },
              ]}
            />
          ))}
        </View>
        {last ? (
          <Button label={t('onboarding.start')} icon="check" onPress={finish} testID="onboarding-start" />
        ) : (
          <Button
            label={t('onboarding.next')}
            icon="arrow-right"
            onPress={() => goTo(page + 1)}
            testID="onboarding-next"
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  top: { height: 52, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: spacing.lg },
  skip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.sm },
  pressed: { opacity: 0.6 },
  page: { paddingHorizontal: spacing.xl, justifyContent: 'center', gap: spacing.xxl },
  art: {
    alignSelf: 'center',
    width: 260,
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: { position: 'absolute', width: 210, height: 210, borderRadius: 105, borderWidth: 2 },
  disc: { width: 150, height: 150, borderRadius: 75, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    right: 40,
    bottom: 44,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { gap: spacing.md },
  center: { textAlign: 'center' },
  bottom: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.xl },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 24 },
});
