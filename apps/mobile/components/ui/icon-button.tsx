import { Pressable, StyleSheet, type PressableProps } from 'react-native';
import { colors, radius } from '@/constants/tokens';

export function IconButton({
  label,
  children,
  ...rest
}: Omit<PressableProps, 'children'> & { label: string; children: React.ReactNode }) {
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

const styles = StyleSheet.create({
  base: {
    width: 40,
    height: 40,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: colors.borderDefault,
  },
  pressed: { opacity: 0.7 },
});
