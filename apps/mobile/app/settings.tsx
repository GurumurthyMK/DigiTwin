import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/shell/screen';
import { BackHeader } from '@/components/shell/back-header';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/tabs';
import { Enter } from '@/components/motion/entrance';
import { useAuth } from '@/lib/auth-store';
import { useTheme, type ThemeName } from '@/lib/theme';
import { spacing } from '@/constants/tokens';

export default function Settings() {
  const router = useRouter();
  const logout = useAuth((s) => s.logout);
  const { theme, setTheme } = useTheme();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      router.replace('/(auth)/login');
    }
  }

  return (
    <Screen>
      <BackHeader title="Settings" />
      <Enter>
        <Card>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Dark is the default. Light is a calmer equivalent for bright rooms.</CardDescription>
          <View style={styles.block}>
            <SegmentedControl
              label="Color theme"
              value={theme}
              onChange={(v: ThemeName) => setTheme(v)}
              options={[
                { value: 'dark', label: 'Dark' },
                { value: 'light', label: 'Light' },
              ]}
            />
          </View>
        </Card>
      </Enter>
      <Enter delay={110}>
        <Card style={styles.card}>
          <CardTitle>Account</CardTitle>
          <CardDescription>End the session on this device</CardDescription>
          <View style={styles.block}>
            <Button title="Sign out" variant="danger" size="sm" loading={signingOut} onPress={signOut} />
          </View>
        </Card>
      </Enter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: spacing.lg },
  block: { marginTop: spacing.md, gap: spacing.md },
});
