import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radius } from '@/constants/tokens';
import { useColors, useTheme } from '@/lib/theme';

/** Segmented tabs + generic segmented control share one native treatment. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const c = useColors();
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(c, theme), [c, theme]);
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={styles.base}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={[styles.item, active && styles.active]}
          >
            <Text style={[styles.text, active && styles.textActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function makeStyles(c: ReturnType<typeof useColors>, theme: 'dark' | 'light') {
  return StyleSheet.create({
    base: {
      flexDirection: 'row',
      backgroundColor: c.wash,
      borderWidth: 1,
      borderColor: c.borderSubtle,
      borderRadius: radius.lg,
      padding: 4,
      gap: 4,
    },
    item: { flex: 1, paddingVertical: 8, borderRadius: radius.sm, alignItems: 'center' },
    active: { backgroundColor: c.brandMuted },
    text: { color: c.muted, fontSize: 13, fontWeight: '500' },
    textActive: { color: theme === 'dark' ? '#fff' : c.brand, fontWeight: '600' },
  });
}
