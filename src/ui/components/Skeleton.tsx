import { useEffect } from 'react';
import { type DimensionValue, type ViewStyle } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { radius as radii, usePalette } from '../theme';

interface SkeletonProps {
  width?: DimensionValue;
  height: number;
  radius?: number;
  style?: ViewStyle;
}

/** A placeholder block that gently pulses while content loads (still when reduce motion is on). */
export function Skeleton({ width = '100%', height, radius = radii.sm, style }: SkeletonProps) {
  const palette = usePalette();
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.45, { duration: 800, reduceMotion: ReduceMotion.System }),
      -1,
      true,
    );
  }, [opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      importantForAccessibility="no"
      style={[
        { width, height, borderRadius: radius, backgroundColor: palette.surfaceMuted },
        style,
        animated,
      ]}
    />
  );
}
