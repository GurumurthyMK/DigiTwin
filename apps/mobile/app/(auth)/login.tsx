import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Hexagon } from 'lucide-react-native';
import { Screen } from '@/components/shell/screen';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Enter } from '@/components/motion/entrance';
import { useAuth } from '@/lib/auth-store';
import { colors, spacing } from '@/constants/tokens';

export default function Login() {
  const router = useRouter();
  const { login, loginDemo, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function submit() {
    if (!email.trim() || !password) {
      setFieldError('Enter your email and password.');
      return;
    }
    setFieldError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.replace('/(tabs)');
    } catch {
      /* error surfaces from the store */
    } finally {
      setBusy(false);
    }
  }

  async function demo() {
    setDemoBusy(true);
    try {
      await loginDemo();
      router.replace('/(tabs)');
    } catch {
      /* error surfaces from the store */
    } finally {
      setDemoBusy(false);
    }
  }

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
          <CardDescription>Sign in to your development operating system.</CardDescription>
          <View style={styles.form}>
            <Input label="Email" placeholder="you@university.edu" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
            <Input label="Password" placeholder="••••••••" secureTextEntry value={password} onChangeText={setPassword} />
            {fieldError || error ? (
              <Text accessibilityRole="alert" style={styles.error}>{fieldError ?? error}</Text>
            ) : null}
            <Button title="Continue" loading={busy} onPress={submit} />
            {process.env.EXPO_PUBLIC_ENABLE_DEMO !== 'false' && (
              <Button title="Explore the seeded demo" variant="secondary" loading={demoBusy} onPress={demo} />
            )}
            <Link href="/(auth)/register" asChild>
              <Button title="Create an account" variant="ghost" />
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
  error: { color: colors.danger, fontSize: 13, backgroundColor: colors.dangerMuted, borderRadius: 10, padding: 10, overflow: 'hidden' },
});
