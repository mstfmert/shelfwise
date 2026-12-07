import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNetInfo } from '@react-native-community/netinfo';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { useBatchScan } from '@/data/useBatchScan';
import { isValidGtin, normalizeBarcode } from '@/domain/barcode';
import { useBatchStore } from '@/state/batchStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { SegmentedControl } from '@/ui/components/SegmentedControl';
import { MIN_TOUCH_TARGET, radius, spacing, typography, usePalette } from '@/ui/theme';

const BARCODE_TYPES = ['ean13', 'ean8', 'upc_a'] as const;
/** In batch mode the same code is ignored for this long, so one scan is not counted twice. */
const REPEAT_SCAN_MS = 2500;

type ScanMode = 'single' | 'batch';

function openProduct(code: string) {
  router.push({ pathname: '/product/[barcode]', params: { barcode: code } });
}

function Scanner({ onCode, continuous }: { onCode: (code: string) => void; continuous: boolean }) {
  const { t } = useTranslation();
  const palette = usePalette();
  const [permission, requestPermission] = useCameraPermissions();
  const isFocused = useIsFocused();
  const lockedRef = useRef(false);
  const lastRef = useRef<{ code: string; at: number } | null>(null);

  // Allow a new scan each time the user comes back to this tab.
  useEffect(() => {
    if (isFocused) lockedRef.current = false;
  }, [isFocused]);

  const onScanned = useCallback(
    ({ data }: BarcodeScanningResult) => {
      const code = normalizeBarcode(data);
      if (lockedRef.current || !isValidGtin(code)) return;
      if (continuous) {
        const now = Date.now();
        const last = lastRef.current;
        if (last && last.code === code && now - last.at < REPEAT_SCAN_MS) return;
        lastRef.current = { code, at: now };
      } else {
        lockedRef.current = true;
      }
      AccessibilityInfo.announceForAccessibility(t('scan.scanned', { code }));
      onCode(code);
    },
    [t, onCode, continuous],
  );

  if (!permission) return <View style={[styles.camera, { backgroundColor: palette.surfaceMuted }]} />;

  if (!permission.granted) {
    return (
      <Card testID="camera-permission">
        <AppText variant="heading">{t('scan.permissionTitle')}</AppText>
        <AppText muted>
          {permission.canAskAgain ? t('scan.permissionBody') : t('scan.permissionDenied')}
        </AppText>
        {permission.canAskAgain ? (
          <Button label={t('scan.permissionButton')} icon="camera" onPress={() => void requestPermission()} />
        ) : (
          <Button
            label={t('scan.openSettings')}
            icon="cog-outline"
            variant="secondary"
            onPress={() => void Linking.openSettings()}
          />
        )}
      </Card>
    );
  }

  return (
    <View
      style={[styles.camera, { borderColor: palette.border }]}
      accessible
      accessibilityLabel={t('scan.cameraLabel')}
      accessibilityHint={t('scan.cameraHint')}
    >
      {isFocused ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }}
          onBarcodeScanned={onScanned}
          testID="camera"
        />
      ) : null}
      <View style={styles.reticle} pointerEvents="none">
        <View style={[styles.corner, styles.topLeft]} />
        <View style={[styles.corner, styles.topRight]} />
        <View style={[styles.corner, styles.bottomLeft]} />
        <View style={[styles.corner, styles.bottomRight]} />
      </View>
    </View>
  );
}

function BatchTray() {
  const { t } = useTranslation();
  const palette = usePalette();
  const drafts = useBatchStore((s) => s.drafts);
  const count = drafts.reduce((sum, draft) => sum + draft.quantity, 0);
  return (
    <Card style={styles.tray} testID="batch-tray">
      <View style={[styles.trayIcon, { backgroundColor: palette.primaryContainer }]}>
        <MaterialCommunityIcons
          name="tray-full"
          size={22}
          color={palette.onPrimaryContainer}
          importantForAccessibility="no"
        />
      </View>
      <View style={styles.trayText}>
        <AppText variant="bodyStrong" accessibilityLiveRegion="polite" testID="batch-count">
          {t('scan.batchCount', { count })}
        </AppText>
        <AppText variant="caption" muted>
          {t('scan.batchHint')}
        </AppText>
      </View>
      <Button
        label={t('scan.review')}
        compact
        disabled={drafts.length === 0}
        onPress={() => router.push('/batch')}
        testID="batch-review"
      />
    </Card>
  );
}

export default function ScanScreen() {
  const { t } = useTranslation();
  const palette = usePalette();
  const { isConnected } = useNetInfo();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ScanMode>('single');
  const addToBatch = useBatchScan();

  const onCode = useCallback(
    (value: string) => {
      if (mode === 'batch') void addToBatch(value);
      else openProduct(value);
    },
    [mode, addToBatch],
  );

  const submit = () => {
    const normalized = normalizeBarcode(code);
    if (!isValidGtin(normalized)) {
      const message = t('scan.invalidBarcode');
      setError(message);
      AccessibilityInfo.announceForAccessibility(message);
      return;
    }
    setError(null);
    setCode('');
    onCode(normalized);
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {isConnected === false ? (
          <View
            style={[styles.banner, { backgroundColor: palette.status.soon.background }]}
            accessibilityLiveRegion="polite"
            testID="offline-banner"
          >
            <AppText color={palette.status.soon.text}>{t('scan.offlineBanner')}</AppText>
          </View>
        ) : null}

        <SegmentedControl
          segments={[
            { value: 'single', label: t('scan.modeSingle'), icon: 'barcode' },
            { value: 'batch', label: t('scan.modeBatch'), icon: 'barcode-scan' },
          ]}
          value={mode}
          onChange={setMode}
          accessibilityLabel={t('scan.modeLabel')}
          testIDPrefix="scan-mode"
        />

        <Scanner onCode={onCode} continuous={mode === 'batch'} />

        {mode === 'batch' ? <BatchTray /> : null}

        <Card>
          <AppText variant="label" nativeID="manual-label">
            {t('scan.manualLabel')}
          </AppText>
          <AppText variant="caption" muted>
            {t('scan.manualHint')}
          </AppText>
          <TextInput
            selectionColor={palette.primary}
            value={code}
            onChangeText={(value) => {
              setCode(value);
              if (error) setError(null);
            }}
            onSubmitEditing={submit}
            placeholder={t('scan.manualPlaceholder')}
            placeholderTextColor={palette.textMuted}
            keyboardType="number-pad"
            returnKeyType="search"
            maxLength={20}
            accessibilityLabel={t('scan.manualLabel')}
            accessibilityHint={t('scan.manualHint')}
            aria-labelledby="manual-label"
            aria-invalid={error !== null}
            style={[
              styles.input,
              {
                color: palette.text,
                backgroundColor: palette.surface,
                borderColor: error ? palette.danger : palette.border,
              },
            ]}
            testID="barcode-input"
          />
          {error ? (
            <AppText color={palette.danger} accessibilityLiveRegion="assertive" testID="barcode-error">
              {error}
            </AppText>
          ) : null}
          <Button label={t('scan.manualSubmit')} icon="magnify" onPress={submit} testID="barcode-submit" />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg },
  tray: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  trayIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  trayText: { flex: 1, gap: 2 },
  banner: { borderRadius: radius.md, padding: spacing.md },
  camera: {
    aspectRatio: 1,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
  },
  reticle: { width: '78%', height: '38%' },
  corner: { position: 'absolute', width: 36, height: 36, borderColor: '#FFFFFF' },
  topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: radius.md },
  topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: radius.md },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: radius.md,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: radius.md,
  },
  input: {
    ...typography.heading,
    minHeight: MIN_TOUCH_TARGET + 4,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    letterSpacing: 1.5,
  },
});
