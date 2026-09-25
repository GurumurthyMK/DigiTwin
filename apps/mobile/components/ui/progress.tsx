import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { colors, motion, radius } from '@/constants/tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function clamp(v: number) {
  if (Number.isNaN(v)) return 0;
  return Math.min(100, Math.max(0, v));
}

export function Progress({ value, label }: { value: number; label?: string }) {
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
      style={styles.track}
    >
      <Animated.View style={[styles.fill, style]} />
    </View>
  );
}

export function ProgressRing({ value, size = 64 }: { value: number; size?: number }) {
  const reduce = useReducedMotion();
  const pct = clamp(value);
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = useSharedValue(c);
  useEffect(() => {
    offset.value = withTiming(c - (pct / 100) * c, { duration: reduce ? 0 : motion.slow });
  }, [c, pct, reduce, offset]);
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: offset.value }));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${Math.round(pct)} percent complete`}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.brand}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c} ${c}`}
          animatedProps={animatedProps}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={styles.pct}>{Math.round(pct)}%</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.07)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.full, backgroundColor: colors.brand },
  center: { alignItems: 'center', justifyContent: 'center' },
  pct: { color: colors.ink, fontSize: 12, fontWeight: '700' },
});
