import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type ColorValue } from 'react-native';

import { useShoppingList } from '@/data/queries';
import { AppText } from '@/ui/components/AppText';

import type { IconName } from '@/ui/components/Button';
import { haptics } from '@/ui/haptics';
import { fonts, MIN_TOUCH_TARGET, radius, spacing, usePalette } from '@/ui/theme';

function tabIcon(name: IconName, activeName: IconName, prominent = false) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    const palette = usePalette();
    const background = prominent ? palette.primary : focused ? palette.primaryContainer : 'transparent';
    const tint = prominent ? palette.onPrimary : typeof color === 'string' ? color : undefined;
    // The icon is drawn with a font glyph; keep it out of what screen readers hear.
    return (
      <View
        style={[styles.indicator, { backgroundColor: background }]}
        importantForAccessibility="no-hide-descendants"
      >
        <MaterialCommunityIcons
          name={focused ? activeName : name}
          color={tint}
          size={22}
          importantForAccessibility="no"
        />
      </View>
    );
  }
  return TabIcon;
}

/** Cart button in the pantry header, with the number of things still to buy. */
function ShoppingButton() {
  const { t } = useTranslation();
  const palette = usePalette();
  const { data: list = [] } = useShoppingList();
  const toBuy = list.filter((item) => !item.checked).length;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        toBuy > 0 ? t('pantry.openShoppingCount', { count: toBuy }) : t('pantry.openShopping')
      }
      onPress={() => router.push('/shopping')}
      hitSlop={4}
      style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
      testID="pantry-shopping"
    >
      <MaterialCommunityIcons
        name="cart-outline"
        size={24}
        color={palette.text}
        importantForAccessibility="no"
      />
      {toBuy > 0 ? (
        <View style={[styles.badge, { backgroundColor: palette.primary, borderColor: palette.background }]}>
          <AppText variant="caption" color={palette.onPrimary} style={styles.badgeText}>
            {toBuy > 99 ? '99+' : String(toBuy)}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

export default function TabsLayout() {
  const { t } = useTranslation();
  const palette = usePalette();
  return (
    <Tabs
      screenListeners={{ tabPress: () => haptics.selection() }}
      screenOptions={{
        headerStyle: { backgroundColor: palette.background },
        headerShadowVisible: false,
        headerTintColor: palette.text,
        headerTitleStyle: { fontFamily: fonts.bold, fontSize: 22 },
        headerTitleAlign: 'left',
        tabBarStyle: {
          backgroundColor: palette.surface,
          borderTopColor: palette.hairline,
        },
        tabBarActiveTintColor: palette.onPrimaryContainer,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.semiBold, fontSize: 12, marginTop: 2 },
        tabBarAllowFontScaling: true,
        sceneStyle: { backgroundColor: palette.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('today.title'),
          headerShown: false,
          tabBarLabel: t('tabs.today'),
          tabBarAccessibilityLabel: t('tabs.today'),
          tabBarIcon: tabIcon('home-variant-outline', 'home-variant'),
          tabBarButtonTestID: 'tab-today',
        }}
      />
      <Tabs.Screen
        name="pantry"
        options={{
          title: t('pantry.title'),
          tabBarLabel: t('tabs.pantry'),
          tabBarAccessibilityLabel: t('tabs.pantry'),
          tabBarIcon: tabIcon('fridge-outline', 'fridge'),
          headerRight: () => <ShoppingButton />,
          tabBarButtonTestID: 'tab-pantry',
        }}
      />
      <Tabs.Screen
        name="scan"
        options={{
          title: t('scan.title'),
          tabBarLabel: t('tabs.scan'),
          tabBarAccessibilityLabel: t('tabs.scan'),
          tabBarIcon: tabIcon('barcode-scan', 'barcode-scan', true),
          tabBarButtonTestID: 'tab-scan',
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: t('stats.title'),
          tabBarLabel: t('tabs.stats'),
          tabBarAccessibilityLabel: t('tabs.stats'),
          tabBarIcon: tabIcon('chart-box-outline', 'chart-box'),
          tabBarButtonTestID: 'tab-stats',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('settings.title'),
          tabBarLabel: t('tabs.settings'),
          tabBarAccessibilityLabel: t('tabs.settings'),
          tabBarIcon: tabIcon('cog-outline', 'cog'),
          tabBarButtonTestID: 'tab-settings',
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  headerButton: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    borderRadius: radius.pill,
  },
  pressed: { opacity: 0.6 },
  badge: {
    position: 'absolute',
    top: 4,
    right: 2,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14 },
  indicator: {
    width: 56,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
