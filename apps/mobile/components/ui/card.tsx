import { StyleSheet, Text, View, type ViewProps } from 'react-native';
import { colors, radius, spacing } from '@/constants/tokens';

export function Card({ style, ...rest }: ViewProps) {
  return <View style={[styles.card, style]} {...rest} />;
}

export function GlassCard({ style, ...rest }: ViewProps) {
  return <View style={[styles.card, styles.glass, style]} {...rest} />;
}

export function CardTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function CardDescription({ children }: { children: React.ReactNode }) {
  return <Text style={styles.desc}>{children}</Text>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.xxl,
  },
  glass: {
    backgroundColor: 'rgba(23, 27, 36, 0.82)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  title: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  desc: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 2 },
});
