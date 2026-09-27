import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Hexagon } from 'lucide-react-native';
import { spacing } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

/** Branded loading experience. The auth gate in _layout.tsx owns routing. */
export default function Splash() {
  const c = useColors();
  return (
    <SafeAreaView style={[styles.base, { backgroundColor: c.bg }]}>
      <View style={[styles.mark, { backgroundColor: c.brand }]}>
        <Hexagon size={22} color="#fff" />
      </View>
      <Text style={[styles.name, { color: c.ink }]}>DigiTwin</Text>
      <Text style={[styles.tag, { color: c.muted }]}>Your development operating system</Text>
      <ActivityIndicator color={c.brand} style={{ marginTop: spacing.xxl }} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  base: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl },
  mark: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 22, fontWeight: '700', marginTop: spacing.lg },
  tag: { fontSize: 13, marginTop: 6 },
});
