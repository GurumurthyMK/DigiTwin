import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { motion, radius } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function clamp(v: number) {
  if (Number.isNaN(v)) return 0;
  return Math.min(100, Math.max(0, v));
}

export function Progress({ value, label }: { value: number; label?: string }) {
  const c = useColors();
  const reduce = useReducedMotion();
  const pct = clamp(value);
  const width = useSharedValue(0);
  useEffect(() => {
    width.value = withTiming(pct, { duration: reduce ? 0 : motion.slow });
  }, [pct, reduce, width]);
  const style = useAnimatedStyle(() => ({ width: `${width.value}%` as const }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? 'Progress'}
      accessibilityValue={{ now: Math.round(pct), min: 0, max: 100 }}
      style={[styles.track, { backgroundColor: c.track }]}
    >
      <Animated.View style={[styles.fill, { backgroundColor: c.brand }, style]} />
    </View>
  );
}

export function ProgressRing({ value, size = 64, label }: { value: number; size?: number; label?: string }) {
  const c = useColors();
  const reduce = useReducedMotion();
  const pct = clamp(value);
  const stroke = 7;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = useSharedValue(circ);
  useEffect(() => {
    offset.value = withTiming(circ - (pct / 100) * circ, { duration: reduce ? 0 : motion.slow });
  }, [circ, pct, reduce, offset]);
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: offset.value }));
  const labelStyle = useMemo(() => ({ color: c.ink }), [c]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label ?? `${Math.round(pct)} percent complete`}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.track} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={c.brand}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circ} ${circ}`}
          animatedProps={animatedProps}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={[styles.pct, labelStyle]}>{Math.round(pct)}%</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: radius.full, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.full },
  center: { alignItems: 'center', justifyContent: 'center' },
  pct: { fontSize: 12, fontWeight: '700' },
});
