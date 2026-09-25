import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { Briefcase, ChevronRight, Settings as SettingsIcon } from 'lucide-react-native';
import { Screen } from '@/components/shell/screen';
import { BackHeader } from '@/components/shell/back-header';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { SkeletonCard } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/states';
import { Enter } from '@/components/motion/entrance';
import { useTwin } from '@/lib/query';
import { useAuth } from '@/lib/auth-store';
import { colors, spacing } from '@/constants/tokens';

export default function Profile() {
  const twinQuery = useTwin();
  const user = useAuth((s) => s.user);

  if (twinQuery.isLoading) {
    return (
      <Screen>
        <BackHeader title="Profile" />
        <SkeletonCard />
      </Screen>
    );
  }
  if (twinQuery.isError || !twinQuery.data) {
    return (
      <Screen>
        <BackHeader title="Profile" />
        <ErrorState onRetry={() => twinQuery.refetch()} />
      </Screen>
    );
  }

  const { education, goal, profile, profile_completeness } = twinQuery.data;
  const rows: [string, string][] = [
    ['University', education?.university ?? '—'],
    ['Degree', education ? `${education.degree} · ${education.department}` : '—'],
    ['Goal', goal ? `${goal.target_role} · ${goal.timeline_months} months` : '—'],
    ['Availability', profile ? `${profile.weekday_hours}h weekdays · ${profile.weekend_hours}h weekends` : '—'],
  ];

  return (
    <Screen>
      <BackHeader title="Profile" />
      <Enter>
        <Card>
          <View style={styles.head}>
            <Avatar name={user?.display_name ?? 'Student'} size={52} />
            <View style={styles.headBody}>
              <Text style={styles.name}>{user?.display_name}</Text>
              <Text style={styles.sub}>{user?.email}</Text>
            </View>
          </View>
          <View style={styles.badges}>
            <Badge tone="brand" label={twinQuery.data.twin.stage} />
            <Badge tone="neutral" label={`${Math.round(profile_completeness * 100)}% complete`} />
          </View>
          <View style={styles.rows}>
            {rows.map(([k, v]) => (
              <View key={k} style={styles.row}>
                <Text style={styles.k}>{k}</Text>
                <Text style={styles.v}>{v}</Text>
              </View>
            ))}
          </View>
          <View style={styles.bar}>
            <Progress value={profile_completeness * 100} label="Profile completeness" />
          </View>
        </Card>
      </Enter>
      <Enter delay={80}>
        <View style={styles.links}>
          <Link href="/opportunities" asChild>
            <Pressable style={styles.linkInner}>
              <Briefcase size={17} color={colors.muted} />
              <Text style={styles.linkLabel}>Opportunities</Text>
              <ChevronRight size={16} color={colors.faint} />
            </Pressable>
          </Link>
          <Link href="/settings" asChild>
            <Pressable style={styles.linkInner}>
              <SettingsIcon size={17} color={colors.muted} />
              <Text style={styles.linkLabel}>Settings</Text>
              <ChevronRight size={16} color={colors.faint} />
            </Pressable>
          </Link>
        </View>
      </Enter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  headBody: { flex: 1 },
  name: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  sub: { color: colors.muted, fontSize: 13, marginTop: 2 },
  badges: { flexDirection: 'row', gap: 8, marginTop: spacing.md },
  rows: { marginTop: spacing.lg, borderTopWidth: 1, borderTopColor: colors.borderSubtle },
  row: { paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  k: { color: colors.faint, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.6 },
  v: { color: colors.ink, fontSize: 13.5, marginTop: 2 },
  bar: { marginTop: spacing.md },
  links: { marginTop: spacing.lg, gap: 8 },
  linkInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 14,
    padding: spacing.lg,
  },
  linkLabel: { flex: 1, color: colors.ink, fontSize: 14, fontWeight: '500' },
});
