import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing } from '@/constants/tokens';
import { useColors } from '@/lib/theme';
import { Enter } from '@/components/motion/entrance';

export function Screen({ children }: { children: React.ReactNode }) {
  const c = useColors();
  const bg = useMemo(() => ({ backgroundColor: c.bg }), [c]);
  return (
    <SafeAreaView style={[styles.safe, bg]} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {children}
        <View style={{ height: spacing.xxxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

export function ScreenHeader({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  const c = useColors();
  return (
    <Enter>
      <View style={styles.header}>
        {eyebrow ? <Text style={[styles.eyebrow, { color: c.accent }]}>{eyebrow}</Text> : null}
        <Text style={[styles.title, { color: c.ink }]}>{title}</Text>
        {description ? <Text style={[styles.desc, { color: c.muted }]}>{description}</Text> : null}
      </View>
    </Enter>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  header: { marginBottom: spacing.xxl },
  eyebrow: { fontSize: 11.5, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
  title: { fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
  desc: { fontSize: 13.5, lineHeight: 20, marginTop: 6 },
});
