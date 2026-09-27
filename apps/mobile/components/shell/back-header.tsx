import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { spacing } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

export function BackHeader({ title }: { title: string }) {
  const c = useColors();
  const router = useRouter();
  return (
    <View style={styles.base}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Back from ${title}`}
        onPress={() => router.back()}
        hitSlop={12}
        style={styles.back}
      >
        <ArrowLeft size={20} color={c.ink} />
      </Pressable>
      <Text style={[styles.title, { color: c.ink }]}>{title}</Text>
      <View style={styles.back} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm, marginBottom: spacing.sm },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '600' },
});
