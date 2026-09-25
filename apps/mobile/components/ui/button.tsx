import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps } from 'react-native';
import { colors, radius } from '@/constants/tokens';

type Variant = 'primary' | 'secondary' | 'ghost' | 'subtle' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface Props extends Omit<PressableProps, 'children'> {
  title: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const heights: Record<Size, number> = { sm: 40, md: 44, lg: 50 };

export function Button({ title, variant = 'primary', size = 'md', loading, disabled, style, ...rest }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        { height: heights[size] },
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'ghost' && styles.ghost,
        variant === 'subtle' && styles.subtle,
        variant === 'danger' && styles.danger,
        pressed && styles.pressed,
        (disabled || loading) && styles.disabled,
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variant === 'primary' ? '#fff' : colors.muted} />
      ) : (
        <Text style={[styles.label, variant === 'primary' && styles.labelPrimary]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
  },
  primary: { backgroundColor: colors.brand },
  secondary: { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: colors.borderDefault },
  ghost: {},
  subtle: { backgroundColor: colors.brandMuted },
  danger: { backgroundColor: colors.dangerMuted, borderWidth: 1, borderColor: 'rgba(255,92,108,0.3)' },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.45 },
  label: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  labelPrimary: { color: '#fff' },
});
