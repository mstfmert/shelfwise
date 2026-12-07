import * as Sentry from '@sentry/react-native';

/**
 * Error reporting is opt-in: it only starts when a DSN is provided at build
 * time through `EXPO_PUBLIC_SENTRY_DSN`. Without one, nothing is sent anywhere.
 */
const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim();

export const isErrorReportingEnabled = Boolean(dsn);

export function initErrorReporting(): void {
  if (!dsn) return;
  Sentry.init({
    dsn,
    sendDefaultPii: false,
    tracesSampleRate: 0.2,
    environment: __DEV__ ? 'development' : 'production',
    beforeBreadcrumb: (breadcrumb) => (breadcrumb.category === 'console' ? null : breadcrumb),
  });
}

export function reportError(error: unknown, context?: Record<string, string>): void {
  if (__DEV__) console.warn(error);
  if (!dsn) return;
  Sentry.captureException(error, context ? { tags: context } : undefined);
}
