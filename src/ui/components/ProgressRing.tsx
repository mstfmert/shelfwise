import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedProps,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface RingSegment {
  value: number;
  color: string;
}

interface ProgressRingProps {
  size: number;
  strokeWidth: number;
  /** Drawn clockwise from the top, each as a share of the sum of all values (or of `total`). */
  segments: RingSegment[];
  total?: number;
  trackColor: string;
  children?: ReactNode;
  /** Gap between segments in degrees. */
  gap?: number;
}

function Segment({
  radius,
  strokeWidth,
  color,
  start,
  length,
  progress,
  center,
}: {
  radius: number;
  strokeWidth: number;
  color: string;
  start: number;
  length: number;
  progress: SharedValue<number>;
  center: number;
}) {
  const circumference = 2 * Math.PI * radius;
  const animatedProps = useAnimatedProps(() => {
    const drawn = Math.max(0, length * progress.value);
    return { strokeDasharray: [drawn * circumference, circumference] };
  });
  return (
    <AnimatedCircle
      cx={center}
      cy={center}
      r={radius}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      fill="none"
      rotation={-90 + start * 360}
      origin={`${center}, ${center}`}
      animatedProps={animatedProps}
    />
  );
}

/**
 * A ring chart (one or more coloured arcs on a track). Purely visual: the
 * parent gives the same numbers to screen readers as text.
 */
export function ProgressRing({
  size,
  strokeWidth,
  segments,
  total,
  trackColor,
  children,
  gap = 10,
}: ProgressRingProps) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = 0;
    progress.value = withTiming(1, { duration: 700, reduceMotion: ReduceMotion.System });
  }, [progress, segments]);

  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const sum = total ?? segments.reduce((acc, s) => acc + s.value, 0);
  const visible = segments.filter((s) => s.value > 0);
  // Round caps reach half a stroke past each end; leave room for them plus the gap.
  const capAngle = (strokeWidth / (2 * Math.PI * radius)) * 360;
  const gapShare = visible.length > 1 ? (gap + capAngle) / 360 : 0;

  const shares = visible.map((segment) => (sum === 0 ? 0 : segment.value / sum));
  const arcs = visible.map((segment, index) => {
    const before = shares.slice(0, index).reduce((acc, share) => acc + share, 0);
    return {
      key: index,
      color: segment.color,
      start: before + gapShare / 2,
      length: Math.max(0.001, (shares[index] ?? 0) - gapShare),
    };
  });

  return (
    <View style={{ width: size, height: size }} importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {arcs.map((arc) => (
          <Segment
            key={arc.key}
            radius={radius}
            strokeWidth={strokeWidth}
            color={arc.color}
            start={arc.start}
            length={arc.length}
            progress={progress}
            center={center}
          />
        ))}
      </Svg>
      {children ? <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
