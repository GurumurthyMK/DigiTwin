import { StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { Hexagon } from 'lucide-react-native';
import { Screen } from '@/components/shell/screen';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Enter } from '@/components/motion/entrance';
import { colors, spacing } from '@/constants/tokens';

/** Auth shell placeholder. Real authentication arrives in Phase 2. */
export default function Login() {
  return (
    <Screen>
      <Enter>
        <View style={styles.brand}>
          <View style={styles.mark}>
            <Hexagon size={18} color="#fff" />
          </View>
          <Text style={styles.name}>DigiTwin</Text>
        </View>
        <Card>
          <CardTitle>Welcome back</CardTitle>
          <CardDescription>Auth shell placeholder — real authentication arrives in Phase 2.</CardDescription>
          <View style={styles.form}>
            <Input label="Email" placeholder="you@university.edu" keyboardType="email-address" autoCapitalize="none" />
            <Input label="Password" placeholder="••••••••" secureTextEntry />
            <Link href="/(tabs)" asChild>
              <Button title="Continue" />
            </Link>
          </View>
        </Card>
      </Enter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: spacing.xxxl },
  mark: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  name: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  form: { marginTop: spacing.lg, gap: spacing.md },
});
