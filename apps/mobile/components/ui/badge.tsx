import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { radius } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

type Tone = 'brand' | 'accent' | 'success' | 'warning' | 'danger' | 'neutral';

export function Badge({ tone = 'neutral', label }: { tone?: Tone; label: string }) {
  const c = useColors();
  const tones: Record<Tone, { bg: string; border: string; text: string }> = useMemo(
    () => ({
      brand: { bg: c.brandMuted, border: c.brandMuted, text: c.brandText },
      accent: { bg: c.accentMuted, border: c.accentMuted, text: c.accentText },
      success: { bg: c.successMuted, border: c.successMuted, text: c.successText },
      warning: { bg: c.warningMuted, border: c.warningMuted, text: c.warningText },
      danger: { bg: c.dangerMuted, border: c.dangerMuted, text: c.dangerText },
      neutral: { bg: c.neutralWash, border: c.borderDefault, text: c.muted },
    }),
    [c],
  );
  const t = tones[tone];
  return (
    <View style={[styles.base, { backgroundColor: t.bg, borderColor: t.border }]}>
      <Text style={[styles.text, { color: t.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  text: { fontSize: 11.5, fontWeight: '600' },
});
