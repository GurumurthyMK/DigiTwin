import type { ReactNode } from 'react';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { motion as timing } from '@/constants/tokens';

/** Page/card entrance. Collapses to a static view when reduced motion is on. */
export function Enter({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return <>{children}</>;
  return (
    <Animated.View entering={FadeInDown.duration(timing.base).delay(delay).springify().damping(22)}>
      {children}
    </Animated.View>
  );
}
