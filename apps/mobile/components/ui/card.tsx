import { useMemo } from 'react';
import { StyleSheet, Text, View, type ViewProps } from 'react-native';
import { radius, spacing } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

export function Card({ style, ...rest }: ViewProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return <View style={[styles.card, style]} {...rest} />;
}

export function GlassCard({ style, ...rest }: ViewProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return <View style={[styles.card, styles.glass, style]} {...rest} />;
}

export function CardTitle({ children }: { children: React.ReactNode }) {
  const c = useColors();
  return <Text style={{ color: c.ink, fontSize: 15, fontWeight: '600' }}>{children}</Text>;
}

export function CardDescription({ children }: { children: React.ReactNode }) {
  const c = useColors();
  return <Text style={{ color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 2 }}>{children}</Text>;
}

function makeStyles(c: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    card: {
      backgroundColor: c.surface,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: c.borderSubtle,
      padding: spacing.xxl,
    },
    glass: {
      backgroundColor: c.glass,
      borderColor: c.glassBorder,
    },
  });
}
