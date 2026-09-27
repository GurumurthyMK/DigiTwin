import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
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
import { useTheme, type ThemeName } from '@/lib/theme';
import { spacing } from '@/constants/tokens';

const FOCUS_KEY = 'digitwin-focus-goal';
const SESSION_KEY = 'digitwin-session-length';
const DENSITY_KEY = 'digitwin-density';
const DEFAULT_FOCUS = '3 hours';
const DEFAULT_SESSION = '50';

export default function Settings() {
  const router = useRouter();
  const logout = useAuth((s) => s.logout);
  const { theme, setTheme } = useTheme();
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [focus, setFocus] = useState(DEFAULT_FOCUS);
  const [session, setSession] = useState(DEFAULT_SESSION);
  const [signingOut, setSigningOut] = useState(false);
  const { notify } = useToast();

  useEffect(() => {
    SecureStore.getItemAsync(FOCUS_KEY).then((v) => { if (v) setFocus(v); }).catch(() => {});
    SecureStore.getItemAsync(SESSION_KEY).then((v) => { if (v) setSession(v); }).catch(() => {});
    SecureStore.getItemAsync(DENSITY_KEY).then((v) => { if (v === 'compact' || v === 'comfortable') setDensity(v); }).catch(() => {});
  }, []);

  function saveAppearance() {
    SecureStore.setItemAsync(DENSITY_KEY, density).catch(() => {});
    notify({ title: 'Appearance saved', description: 'Your theme applies across every screen.', tone: 'success' });
  }

  function saveStudyDefaults() {
    SecureStore.setItemAsync(FOCUS_KEY, focus).catch(() => {});
    SecureStore.setItemAsync(SESSION_KEY, session).catch(() => {});
    notify({ title: 'Study defaults saved', description: 'Used when shaping your plans.', tone: 'success' });
  }

  function resetStudyDefaults() {
    setFocus(DEFAULT_FOCUS);
    setSession(DEFAULT_SESSION);
    SecureStore.setItemAsync(FOCUS_KEY, DEFAULT_FOCUS).catch(() => {});
    SecureStore.setItemAsync(SESSION_KEY, DEFAULT_SESSION).catch(() => {});
    notify({ title: 'Study defaults reset', tone: 'success' });
  }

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
            <SegmentedControl
              label="Interface density"
              value={density}
              onChange={setDensity}
              options={[
                { value: 'comfortable', label: 'Comfortable' },
                { value: 'compact', label: 'Compact' },
              ]}
            />
            <Button title="Save appearance" size="sm" variant="secondary" onPress={saveAppearance} />
          </View>
        </Card>
      </Enter>
      <Enter delay={70}>
        <Card style={styles.card}>
          <CardTitle>Study defaults</CardTitle>
          <CardDescription>Used when shaping your plans</CardDescription>
          <View style={styles.block}>
            <Input label="Daily focus goal" value={focus} onChangeText={setFocus} />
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
            <Button title="Save changes" size="sm" onPress={saveStudyDefaults} />
            <Button title="Reset" size="sm" variant="secondary" onPress={resetStudyDefaults} />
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
