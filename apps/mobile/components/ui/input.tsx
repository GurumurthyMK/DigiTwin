import { useMemo } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { radius, spacing } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

interface Props extends TextInputProps {
  label?: string;
  hint?: string;
}

export function Input({ label, hint, style, ...rest }: Props) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={c.faint}
        style={[styles.input, style]}
        {...rest}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

function makeStyles(c: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    label: { color: c.muted, fontSize: 12.5, fontWeight: '500', marginBottom: 6 },
    input: {
      height: 46,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: c.borderDefault,
      backgroundColor: c.wash,
      paddingHorizontal: spacing.lg,
      color: c.ink,
      fontSize: 14,
    },
    hint: { color: c.faint, fontSize: 12, marginTop: 6 },
  });
}
