import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Hexagon } from 'lucide-react-native';
import { Screen } from '@/components/shell/screen';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Enter } from '@/components/motion/entrance';
import { useAuth } from '@/lib/auth-store';
import { spacing, type ThemeColors } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

export default function Register() {
  const c = useColors();
  const styles = useMemo(() => getStyles(c), [c]);
  const router = useRouter();
  const { register, error } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function submit() {
    if (!name.trim() || !email.trim()) {
      setFieldError('Tell us your name and email.');
      return;
    }
    if (password.length < 8) {
      setFieldError('Use a password of at least 8 characters.');
      return;
    }
    setFieldError(null);
    setBusy(true);
    try {
      await register(email.trim(), password, name.trim());
      router.replace('/(onboarding)/onboarding');
    } catch {
      /* error surfaces from the store */
    } finally {
      setBusy(false);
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
          <CardTitle>Create your account</CardTitle>
          <CardDescription>Thirty seconds now — your Twin does the rest.</CardDescription>
          <View style={styles.form}>
            <Input label="Full name" placeholder="Aarav Sharma" value={name} onChangeText={setName} />
            <Input label="Email" placeholder="you@university.edu" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
            <Input label="Password" placeholder="At least 8 characters" secureTextEntry value={password} onChangeText={setPassword} />
            {fieldError || error ? (
              <Text accessibilityRole="alert" style={styles.error}>{fieldError ?? error}</Text>
            ) : null}
            <Button title="Create account" loading={busy} onPress={submit} />
            <Link href="/(auth)/login" asChild>
              <Button title="Back to sign in" variant="ghost" />
            </Link>
          </View>
        </Card>
      </Enter>
    </Screen>
  );
}

const getStyles = (c: ThemeColors) => StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: spacing.xxxl },
  mark: { width: 36, height: 36, borderRadius: 10, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' },
  name: { color: c.ink, fontSize: 17, fontWeight: '700' },
  form: { marginTop: spacing.lg, gap: spacing.md },
  error: { color: c.danger, fontSize: 13, backgroundColor: c.dangerMuted, borderRadius: 10, padding: 10, overflow: 'hidden' },
});
