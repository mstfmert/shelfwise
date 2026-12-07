import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { ColorValue } from 'react-native';

import type { IconName } from '@/ui/components/Button';
import { usePalette } from '@/ui/theme';

function tabIcon(name: IconName) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    // The icon is drawn with a font glyph; keep it out of what screen readers hear.
    return (
      <MaterialCommunityIcons
        name={name}
        color={typeof color === 'string' ? color : undefined}
        size={size}
        importantForAccessibility="no"
      />
    );
  }
  return TabIcon;
}

export default function TabsLayout() {
  const { t } = useTranslation();
  const palette = usePalette();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: palette.surface },
        headerTintColor: palette.text,
        tabBarStyle: { backgroundColor: palette.surface, borderTopColor: palette.surfaceMuted },
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarLabelStyle: { fontSize: 12 },
        tabBarAllowFontScaling: true,
        sceneStyle: { backgroundColor: palette.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('scan.title'),
          tabBarLabel: t('tabs.scan'),
          tabBarAccessibilityLabel: t('tabs.scan'),
          tabBarIcon: tabIcon('barcode-scan'),
          tabBarButtonTestID: 'tab-scan',
        }}
      />
      <Tabs.Screen
        name="pantry"
        options={{
          title: t('pantry.title'),
          tabBarLabel: t('tabs.pantry'),
          tabBarAccessibilityLabel: t('tabs.pantry'),
          tabBarIcon: tabIcon('fridge-outline'),
          tabBarButtonTestID: 'tab-pantry',
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: t('stats.title'),
          tabBarLabel: t('tabs.stats'),
          tabBarAccessibilityLabel: t('tabs.stats'),
          tabBarIcon: tabIcon('chart-bar'),
          tabBarButtonTestID: 'tab-stats',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('settings.title'),
          tabBarLabel: t('tabs.settings'),
          tabBarAccessibilityLabel: t('tabs.settings'),
          tabBarIcon: tabIcon('cog-outline'),
          tabBarButtonTestID: 'tab-settings',
        }}
      />
    </Tabs>
  );
}
