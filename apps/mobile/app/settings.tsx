import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/shell/screen';
import { BackHeader } from '@/components/shell/back-header';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SegmentedControl } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/toast';
import { Enter } from '@/components/motion/entrance';
import { useAuth } from '@/lib/auth-store';
import { spacing } from '@/constants/tokens';

export default function Settings() {
  const router = useRouter();
  const logout = useAuth((s) => s.logout);
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [session, setSession] = useState('50');
  const [signingOut, setSigningOut] = useState(false);
  const { notify } = useToast();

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
          <CardDescription>Dark-first; light theme is a later-phase option.</CardDescription>
          <View style={styles.block}>
            <SegmentedControl
              label="Interface density"
              value={density}
              onChange={setDensity}
              options={[
                { value: 'comfortable', label: 'Comfortable' },
                { value: 'compact', label: 'Compact' },
              ]}
            />
          </View>
        </Card>
      </Enter>
      <Enter delay={70}>
        <Card style={styles.card}>
          <CardTitle>Study defaults</CardTitle>
          <CardDescription>Used to shape placeholder plans</CardDescription>
          <View style={styles.block}>
            <Input label="Daily focus goal" defaultValue="3 hours" />
            <Select
              label="Preferred session length"
              value={session}
              onValueChange={setSession}
              options={[
                { value: '25', label: '25 min · Pomodoro' },
                { value: '50', label: '50 min · Deep work' },
                { value: '90', label: '90 min · Immersion' },
              ]}
            />
          </View>
          <View style={styles.cta}>
            <Button
              title="Save changes"
              size="sm"
              onPress={() => notify({ title: 'Preferences saved', description: 'Phase 1 placeholder — nothing persisted.', tone: 'success' })}
            />
            <Button title="Reset" size="sm" variant="secondary" />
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
  cta: { flexDirection: 'row', gap: 8, marginTop: spacing.lg },
});
