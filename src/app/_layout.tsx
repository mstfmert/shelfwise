import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import NetInfo from '@react-native-community/netinfo';
import * as Sentry from '@sentry/react-native';
import { focusManager, onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, AppState, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { DatabaseProvider } from '@/data/database';
import { initI18n } from '@/i18n';
import { initErrorReporting, isErrorReportingEnabled, reportError } from '@/monitoring/sentry';
import { useReminderSync } from '@/notifications/useReminderSync';
import { useWidgetSync } from '@/widget/useWidgetSync';
import { useSettingsHydrated, useSettingsStore } from '@/state/settingsStore';
import { Snackbar } from '@/ui/components/Snackbar';
import { fonts, usePalette } from '@/ui/theme';

initErrorReporting();
initI18n();
// Keep the splash screen up until the fonts are ready, so text never jumps.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);
SplashScreen.setOptions({ duration: 250, fade: true });

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)),
);

function useAppFocus() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) =>
      focusManager.setFocused(status === 'active'),
    );
    return () => subscription.remove();
  }, []);
}

function AppShell() {
  const palette = usePalette();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const language = useSettingsStore((s) => s.language);
  const remindersRevision = useSettingsStore((s) => s.remindersRevision);
  const onboardingDone = useSettingsStore((s) => s.onboardingDone);

  useAppFocus();
  useReminderSync(remindersRevision);
  useWidgetSync();
  useEffect(() => {
    initI18n(language);
  }, [language, i18n]);

  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: palette.background },
          headerShadowVisible: false,
          headerTintColor: palette.text,
          headerTitleStyle: { color: palette.text, fontFamily: fonts.semiBold },
          contentStyle: { backgroundColor: palette.background },
        }}
      >
        <Stack.Protected guard={onboardingDone}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t('tabs.today') }} />
          <Stack.Screen name="product/[barcode]" options={{ title: t('product.title') }} />
          <Stack.Screen name="item/[id]" options={{ title: t('item.title'), presentation: 'modal' }} />
          <Stack.Screen name="add-item" options={{ title: t('addItem.title'), presentation: 'modal' }} />
          <Stack.Screen name="shopping" options={{ title: t('shopping.title') }} />
          <Stack.Screen name="batch" options={{ title: t('batch.title'), presentation: 'modal' }} />
          <Stack.Screen name="scan-date" options={{ title: t('scanDate.title'), presentation: 'modal' }} />
          <Stack.Screen name="recipes" options={{ title: t('recipes.title') }} />
          <Stack.Screen name="recipe/[id]" options={{ title: t('recipes.title') }} />
        </Stack.Protected>
        <Stack.Protected guard={!onboardingDone}>
          <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
        </Stack.Protected>
      </Stack>
      <Snackbar bottomOffset={insets.bottom + 72} />
      <StatusBar style="auto" />
    </View>
  );
}

function Loading() {
  return (
    <View style={[styles.flex, styles.center]}>
      <ActivityIndicator size="large" />
    </View>
  );
}

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });
  // Settings are read from storage asynchronously; wait so the first screen is the right one.
  const settingsReady = useSettingsHydrated();
  const ready = (fontsLoaded || fontError !== null) && settingsReady;
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { mutations: { onError: (error) => reportError(error, { area: 'mutation' }) } },
      }),
  );
  if (!ready) return null;
  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <Suspense fallback={<Loading />}>
            <DatabaseProvider>
              <AppShell />
            </DatabaseProvider>
          </Suspense>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
});

export default isErrorReportingEnabled ? Sentry.wrap(RootLayout) : RootLayout;
