import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/constants/tokens';

type Tone = 'brand' | 'accent' | 'success' | 'warning' | 'danger' | 'neutral';

const tones: Record<Tone, { bg: string; border: string; text: string }> = {
  brand: { bg: colors.brandMuted, border: 'rgba(109,93,251,0.3)', text: '#B9B0FF' },
  accent: { bg: colors.accentMuted, border: 'rgba(66,217,255,0.28)', text: '#7FE3FF' },
  success: { bg: colors.successMuted, border: 'rgba(53,208,127,0.28)', text: '#5FE3A1' },
  warning: { bg: colors.warningMuted, border: 'rgba(255,184,77,0.3)', text: '#FFC878' },
  danger: { bg: colors.dangerMuted, border: 'rgba(255,92,108,0.3)', text: '#FF8A96' },
  neutral: { bg: 'rgba(255,255,255,0.05)', border: colors.borderDefault, text: colors.muted },
};

export function Badge({ tone = 'neutral', label }: { tone?: Tone; label: string }) {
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
