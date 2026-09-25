import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/constants/tokens';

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

export const Tabs = SegmentedControl<string>;

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radius.lg,
    padding: 4,
    gap: 4,
  },
  item: { flex: 1, paddingVertical: 8, borderRadius: radius.sm, alignItems: 'center' },
  active: { backgroundColor: colors.brandMuted },
  text: { color: colors.muted, fontSize: 13, fontWeight: '500' },
  textActive: { color: '#fff', fontWeight: '600' },
});
