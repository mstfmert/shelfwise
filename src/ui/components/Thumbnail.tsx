import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image, StyleSheet, View } from 'react-native';

import type { StorageLocation } from '@/domain/pantry';

import { radius, usePalette } from '../theme';
import type { IconName } from './Button';

export const LOCATION_ICONS: Record<StorageLocation, IconName> = {
  fridge: 'fridge-outline',
  freezer: 'snowflake',
  pantry: 'cupboard-outline',
};

/** Product photo, or the storage icon on a tinted tile when there is none. */
export function Thumbnail({
  uri,
  location,
  size = 56,
}: {
  uri: string | null;
  location: StorageLocation;
  size?: number;
}) {
  const palette = usePalette();
  const box = { width: size, height: size, borderRadius: Math.min(radius.md, size / 3) };
  if (uri) {
    return (
      <View style={[box, styles.frame, { backgroundColor: palette.surface, borderColor: palette.hairline }]}>
        <Image source={{ uri }} style={styles.image} resizeMode="contain" accessibilityIgnoresInvertColors />
      </View>
    );
  }
  return (
    <View style={[box, styles.placeholder, { backgroundColor: palette.primaryContainer }]}>
      <MaterialCommunityIcons
        name={LOCATION_ICONS[location]}
        size={size * 0.45}
        color={palette.onPrimaryContainer}
        importantForAccessibility="no"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, padding: 4 },
  image: { width: '100%', height: '100%' },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
