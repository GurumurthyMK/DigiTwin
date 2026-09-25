import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Hexagon } from 'lucide-react-native';
import { colors, spacing } from '@/constants/tokens';

/** Branded loading experience. The auth gate in _layout.tsx owns routing. */
export default function Splash() {
  return (
    <SafeAreaView style={styles.base}>
      <View style={styles.mark}>
        <Hexagon size={22} color="#fff" />
      </View>
      <Text style={styles.name}>DigiTwin</Text>
      <Text style={styles.tag}>Your development operating system</Text>
      <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.xxl }} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  base: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl },
  mark: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { color: colors.ink, fontSize: 22, fontWeight: '700', marginTop: spacing.lg },
  tag: { color: colors.muted, fontSize: 13, marginTop: 6 },
});
