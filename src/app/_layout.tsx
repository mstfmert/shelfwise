import NetInfo from '@react-native-community/netinfo';
import * as Sentry from '@sentry/react-native';
import { focusManager, onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, AppState, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { DatabaseProvider } from '@/data/database';
import { initI18n } from '@/i18n';
import { initErrorReporting, isErrorReportingEnabled, reportError } from '@/monitoring/sentry';
import { useReminderSync } from '@/notifications/useReminderSync';
import { useSettingsStore } from '@/state/settingsStore';
import { Snackbar } from '@/ui/components/Snackbar';
import { usePalette } from '@/ui/theme';

initErrorReporting();
initI18n();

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

  useAppFocus();
  useReminderSync(remindersRevision);
  useEffect(() => {
    initI18n(language);
  }, [language, i18n]);

  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: palette.surface },
          headerTintColor: palette.text,
          headerTitleStyle: { color: palette.text },
          contentStyle: { backgroundColor: palette.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t('tabs.scan') }} />
        <Stack.Screen name="product/[barcode]" options={{ title: t('product.title') }} />
        <Stack.Screen name="add-item" options={{ title: t('addItem.title'), presentation: 'modal' }} />
      </Stack>
      <Snackbar bottomOffset={insets.bottom + 64} />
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
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { mutations: { onError: (error) => reportError(error, { area: 'mutation' }) } },
      }),
  );
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <Suspense fallback={<Loading />}>
          <DatabaseProvider>
            <AppShell />
          </DatabaseProvider>
        </Suspense>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
});

export default isErrorReportingEnabled ? Sentry.wrap(RootLayout) : RootLayout;
