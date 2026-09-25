import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radius, spacing } from '@/constants/tokens';

interface Props extends TextInputProps {
  label?: string;
  hint?: string;
}

export function Input({ label, hint, style, ...rest }: Props) {
  return (
    <View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.faint}
        style={[styles.input, style]}
        {...rest}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.muted, fontSize: 12.5, fontWeight: '500', marginBottom: 6 },
  input: {
    height: 46,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: spacing.lg,
    color: colors.ink,
    fontSize: 14,
  },
  hint: { color: colors.faint, fontSize: 12, marginTop: 6 },
});
