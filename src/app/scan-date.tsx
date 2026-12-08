import { CameraView, useCameraPermissions } from 'expo-camera';
import { File } from 'expo-file-system';
import { getLocales } from 'expo-localization';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useToday } from '@/data/useToday';
import { findExpiryDates, prefersMonthFirst, type DateCandidate } from '@/domain/expiryText';
import { reportError } from '@/monitoring/sentry';
import { canReadText, readTextFromImage } from '@/ocr/readText';
import { useDateScanStore } from '@/state/dateScanStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { formatDate } from '@/ui/format';
import { haptics } from '@/ui/haptics';
import { MIN_TOUCH_TARGET, radius, spacing, usePalette } from '@/ui/theme';

type Status =
  | { kind: 'ready' }
  | { kind: 'reading' }
  | { kind: 'found'; candidates: DateCandidate[] }
  | { kind: 'none' }
  | { kind: 'error' };

function deviceMonthFirst(): boolean {
  const tag = getLocales()[0]?.languageTag;
  return tag ? prefersMonthFirst(tag) : false;
}

/** Reads the best-before date off a pack with the camera, or from a photo. */
function discardPhoto(uri: string) {
  try {
    new File(uri).delete();
  } catch (error) {
    reportError(error, { area: 'scan-date-cleanup' });
  }
}

export default function ScanDateScreen() {
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [status, setStatus] = useState<Status>({ kind: 'ready' });
  const pick = useDateScanStore((s) => s.pick);

  const readImage = async (uri: string) => {
    const lines = await readTextFromImage(uri);
    const candidates = findExpiryDates(lines, today, { monthFirst: deviceMonthFirst() });
    if (candidates.length === 0) {
      haptics.warning();
      setStatus({ kind: 'none' });
      AccessibilityInfo.announceForAccessibility(t('scanDate.none'));
      return;
    }
    haptics.success();
    setStatus({ kind: 'found', candidates });
    AccessibilityInfo.announceForAccessibility(t('scanDate.foundCount', { count: candidates.length }));
  };

  const run = async (getImage: () => Promise<{ uri: string; temporary: boolean } | null>) => {
    setStatus({ kind: 'reading' });
    let image: { uri: string; temporary: boolean } | null = null;
    try {
      image = await getImage();
      if (image === null) {
        setStatus({ kind: 'ready' });
        return;
      }
      await readImage(image.uri);
    } catch (error) {
      reportError(error, { area: 'scan-date' });
      setStatus({ kind: 'error' });
    } finally {
      // The camera's photo is only needed for reading; it does not stay on the phone.
      if (image?.temporary) discardPhoto(image.uri);
    }
  };

  const capture = () =>
    run(async () => {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 0.8, shutterSound: false });
      return photo ? { uri: photo.uri, temporary: true } : null;
    });

  const choosePhoto = () =>
    run(async () => {
      const picked = await File.pickFileAsync({ mimeTypes: ['image/*'] });
      return picked.canceled ? null : { uri: picked.result.uri, temporary: false };
    });

  const choose = (candidate: DateCandidate) => {
    haptics.selection();
    pick(candidate.date);
    router.back();
  };

  const reading = status.kind === 'reading';
  const cameraReady = permission?.granted === true;

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
      testID="scan-date-screen"
    >
      <AppText muted>{t('scanDate.hint')}</AppText>

      {!canReadText ? (
        <Card testID="scan-date-unsupported">
          <AppText>{t('scanDate.unsupported')}</AppText>
        </Card>
      ) : null}

      {permission && !permission.granted ? (
        <Card testID="scan-date-permission">
          <AppText variant="heading">{t('scan.permissionTitle')}</AppText>
          <AppText muted>
            {permission.canAskAgain ? t('scanDate.permissionBody') : t('scan.permissionDenied')}
          </AppText>
          {permission.canAskAgain ? (
            <Button
              label={t('scan.permissionButton')}
              icon="camera"
              onPress={() => void requestPermission()}
            />
          ) : (
            <Button
              label={t('scan.openSettings')}
              icon="cog-outline"
              variant="secondary"
              onPress={() => void Linking.openSettings()}
            />
          )}
        </Card>
      ) : null}

      {cameraReady ? (
        <View
          style={[styles.camera, { borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
          accessible
          accessibilityLabel={t('scanDate.cameraLabel')}
        >
          <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" testID="date-camera" />
          <View style={styles.frameArea} pointerEvents="none">
            <View style={[styles.frame, { borderColor: palette.onPrimary }]} />
          </View>
        </View>
      ) : null}

      <View style={styles.actions}>
        {cameraReady ? (
          <Button
            label={reading ? t('scanDate.reading') : t('scanDate.read')}
            icon="text-recognition"
            loading={reading}
            disabled={reading || !canReadText}
            onPress={() => void capture()}
            testID="scan-date-read"
          />
        ) : null}
        <Button
          label={t('scanDate.usePhoto')}
          icon="image-outline"
          variant="secondary"
          disabled={reading || !canReadText}
          onPress={() => void choosePhoto()}
          testID="scan-date-photo"
        />
      </View>

      {status.kind === 'found' ? (
        <Card style={styles.results} testID="scan-date-results">
          <AppText variant="heading">{t('scanDate.found')}</AppText>
          <AppText variant="caption" muted>
            {t('scanDate.foundHint')}
          </AppText>
          {status.candidates.map((candidate, index) => (
            <Pressable
              key={candidate.date}
              onPress={() => choose(candidate)}
              accessibilityRole="button"
              accessibilityLabel={t('scanDate.useDate', { date: formatDate(candidate.date, i18n.language) })}
              accessibilityHint={candidate.monthOnly ? t('scanDate.monthOnly') : undefined}
              style={({ pressed }) => [
                styles.candidate,
                {
                  backgroundColor: index === 0 ? palette.primaryContainer : palette.surfaceMuted,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
              testID={`scan-date-candidate-${index}`}
            >
              <MaterialCommunityIcons
                name={index === 0 ? 'calendar-check' : 'calendar-outline'}
                size={24}
                color={index === 0 ? palette.onPrimaryContainer : palette.textMuted}
              />
              <View style={styles.candidateText}>
                <AppText variant="bodyStrong">{formatDate(candidate.date, i18n.language)}</AppText>
                <AppText variant="caption" muted numberOfLines={1}>
                  {candidate.monthOnly
                    ? t('scanDate.readAsMonth', { text: candidate.source })
                    : t('scanDate.readAs', { text: candidate.source })}
                </AppText>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color={palette.textMuted} />
            </Pressable>
          ))}
        </Card>
      ) : null}

      {status.kind === 'none' || status.kind === 'error' ? (
        <Card testID="scan-date-none">
          <AppText variant="heading">
            {status.kind === 'none' ? t('scanDate.none') : t('scanDate.error')}
          </AppText>
          <AppText muted>{t('scanDate.noneHint')}</AppText>
        </Card>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
  camera: {
    aspectRatio: 4 / 3,
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  frameArea: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  frame: {
    width: '82%',
    height: '28%',
    borderWidth: 3,
    borderRadius: radius.lg,
  },
  actions: { gap: spacing.sm },
  results: { gap: spacing.sm },
  candidate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MIN_TOUCH_TARGET + 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
  },
  candidateText: { flex: 1, gap: 2 },
});
