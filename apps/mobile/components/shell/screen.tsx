import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '@/constants/tokens';
import { Enter } from '@/components/motion/entrance';

export function Screen({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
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
  return (
    <Enter>
      <View style={styles.header}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.desc}>{description}</Text> : null}
      </View>
    </Enter>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  header: { marginBottom: spacing.xxl },
  eyebrow: { color: colors.accent, fontSize: 11.5, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
  title: { color: colors.ink, fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
  desc: { color: colors.muted, fontSize: 13.5, lineHeight: 20, marginTop: 6 },
});
