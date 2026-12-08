import { initI18n } from '@/i18n';

// Tests read English strings, whatever the machine's locale is.
initI18n('en');

// Gesture Handler 3 needs the native UI runtime. Swiping is covered on the device
// (Maestro); here the row renders its content and is driven by its accessibility actions.
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const { forwardRef } = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const Swipeable = forwardRef<unknown, { children?: React.ReactNode; testID?: string }>(function Swipeable(
    { children, testID },
    _ref,
  ) {
    return <View testID={testID}>{children}</View>;
  });
  return { __esModule: true, default: Swipeable, SwipeDirection: { LEFT: 'left', RIGHT: 'right' } };
});

// Error reporting is off in tests (there is no DSN); the SDK itself ships ES modules Jest would have to transform.
jest.mock('@/monitoring/sentry', () => ({
  initErrorReporting: jest.fn(),
  isErrorReportingEnabled: false,
  reportError: jest.fn(),
}));

// Settings are persisted with the SQLite key-value store, which needs the native module; keep them in memory.
jest.mock('expo-sqlite/kv-store', () => {
  const values = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: async (key: string) => values.get(key) ?? null,
      setItem: async (key: string, value: string) => void values.set(key, value),
      removeItem: async (key: string) => void values.delete(key),
    },
  };
});

// Text recognition is a native module (ML Kit); tests set what it "reads" per case.
jest.mock('expo-text-extractor', () => ({
  isSupported: true,
  extractTextFromImage: jest.fn(async () => []),
}));

// Home screen widgets are drawn natively (and the module looks up its TurboModule on import);
// render widget trees as plain views so their content can be asserted.
jest.mock('react-native-android-widget', () => {
  const { Text, View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    FlexWidget: ({ children, ...props }: { children?: import('react').ReactNode }) => (
      <View {...props}>{children}</View>
    ),
    TextWidget: ({ text }: { text: string }) => <Text>{text}</Text>,
    IconWidget: () => null,
    requestWidgetUpdate: jest.fn(async () => undefined),
    registerWidgetTaskHandler: jest.fn(),
  };
});
