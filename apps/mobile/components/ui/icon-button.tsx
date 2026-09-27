import { useMemo } from 'react';
import { Pressable, StyleSheet, type PressableProps } from 'react-native';
import { radius } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

export function IconButton({
  label,
  children,
  ...rest
}: Omit<PressableProps, 'children'> & { label: string; children: React.ReactNode }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.base, pressed && styles.pressed]}
      {...rest}
    >
      {children}
    </Pressable>
  );
}

function makeStyles(c: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    base: {
      width: 40,
      height: 40,
      borderRadius: radius.lg,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.wash,
      borderWidth: 1,
      borderColor: c.borderDefault,
    },
    pressed: { opacity: 0.7 },
  });
}
