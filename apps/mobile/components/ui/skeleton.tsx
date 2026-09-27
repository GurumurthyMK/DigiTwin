import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { radius } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

export function Skeleton({ width = '100%', height = 14 }: { width?: DimensionValue; height?: number }) {
  const c = useColors();
  const reduce = useReducedMotion();
  const opacity = useSharedValue(0.5);
  useEffect(() => {
    if (!reduce) opacity.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
  }, [opacity, reduce]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[{ backgroundColor: c.track, borderRadius: radius.sm }, { width, height }, style]} />;
}

export function SkeletonCard() {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderSubtle }]}>
      <Skeleton width="40%" />
      <View style={{ height: 12 }} />
      <Skeleton width="70%" height={11} />
      <View style={{ height: 8 }} />
      <Skeleton width="55%" height={11} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
  },
});
