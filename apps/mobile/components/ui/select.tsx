import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, ChevronDown } from 'lucide-react-native';
import { radius, spacing } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

export interface Option {
  value: string;
  label: string;
}

/** Native select: pressable trigger opening a bottom-sheet option list. */
export function Select({
  label,
  placeholder = 'Select…',
  options,
  value,
  onValueChange,
}: {
  label?: string;
  placeholder?: string;
  options: Option[];
  value?: string;
  onValueChange?: (v: string) => void;
}) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  return (
    <View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ?? placeholder}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.trigger, pressed && { opacity: 0.8 }]}
      >
        <Text style={[styles.value, !selected && styles.placeholder]}>{selected?.label ?? placeholder}</Text>
        <ChevronDown size={16} color={c.faint} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.scrim} onPress={() => setOpen(false)} accessibilityLabel="Close options" />
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.handle} />
          <FlatList
            data={options}
            keyExtractor={(o) => o.value}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() => {
                  onValueChange?.(item.value);
                  setOpen(false);
                }}
                style={styles.row}
              >
                <Text style={styles.rowLabel}>{item.label}</Text>
                {item.value === value ? <Check size={16} color={c.accent} /> : null}
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

function makeStyles(c: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    label: { color: c.muted, fontSize: 12.5, fontWeight: '500', marginBottom: 6 },
    trigger: {
      height: 46,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: c.borderDefault,
      backgroundColor: c.wash,
      paddingHorizontal: spacing.lg,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    value: { color: c.ink, fontSize: 14 },
    placeholder: { color: c.faint },
    scrim: { flex: 1, backgroundColor: c.scrim },
    sheet: { backgroundColor: c.elevated, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, padding: spacing.lg, maxHeight: '60%' },
    handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: c.handle, alignSelf: 'center', marginBottom: spacing.md },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: c.borderSubtle },
    rowLabel: { color: c.ink, fontSize: 14 },
  });
}
