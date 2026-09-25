import { StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react-native';
import { Screen, ScreenHeader } from '@/components/shell/screen';
import { UtilityBar } from '@/components/shell/utility-bar';
import { Card, CardDescription, CardTitle, GlassCard } from '@/components/ui/card';
import { Progress, ProgressRing } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Enter } from '@/components/motion/entrance';
import { useQuery } from '@tanstack/react-query';
import { insight, skills, todayPlan } from '@/constants/placeholders';
import { useTwin } from '@/lib/query';
import { useAuth } from '@/lib/auth-store';
import { api } from '@/lib/api';
import type { MatchedOpportunity } from '@/lib/ecosystem-types';
import { colors, spacing } from '@/constants/tokens';

function GoalHero() {
  const twinQuery = useTwin();
  if (twinQuery.isLoading) {
    return (
      <GlassCard>
        <Skeleton width="40%" />
        <View style={{ height: 8 }} />
        <Skeleton width="75%" height={20} />
      </GlassCard>
    );
  }
  const goal = twinQuery.data?.goal;
  const twin = twinQuery.data?.twin;
  if (!goal || !twin) {
    return (
      <GlassCard>
        <Badge tone="brand" label="Current goal" />
        <Text style={styles.goal}>Seed your Twin to set a goal</Text>
        <Text style={styles.sub}>Onboarding takes about two minutes.</Text>
        <Link href="/(onboarding)/onboarding" asChild>
          <Button title="Start setup" />
        </Link>
      </GlassCard>
    );
  }
  const coverage = twin.pace.required_weekly_hours > 0
    ? Math.min(100, (twin.weekly_capacity_hours / twin.pace.required_weekly_hours) * 100)
    : 0;
  return (
    <GlassCard>
      <Badge tone="brand" label="Current goal" />
      <Text style={styles.goal}>Become an {goal.target_role}</Text>
      <Text style={styles.sub}>{goal.timeline_months}-month timeline · {twin.weekly_capacity_hours}h/week · Twin {twin.stage}</Text>
      <View style={styles.ringRow}>
        <ProgressRing value={coverage} />
        <View style={styles.ringMeta}>
          <Progress value={coverage} label="Capacity versus required pace" />
          <Text style={styles.streakText}>
            {twin.pace.verdict === 'on_track' ? 'Capacity covers the required pace' : 'Pace is tight — see Twin for why'}
          </Text>
        </View>
      </View>
      <Button title="Continue studying" />
    </GlassCard>
  );
}

export default function Home() {
  const user = useAuth((s) => s.user);
  const firstName = user?.display_name?.split(' ')[0] ?? 'there';
  return (
    <Screen>
      <UtilityBar />
      <ScreenHeader
        eyebrow="Daily command center"
        title={`Good evening, ${firstName}.`}
        description="Your Twin, today's focus, and what needs attention."
      />

      <Enter>
        <GoalHero />
      </Enter>

      <Enter delay={60}>
        <Card style={styles.card}>
          <CardTitle>Up next</CardTitle>
          <CardDescription>ML: gradient descent intuition · 55 min</CardDescription>
          <View style={styles.plan}>
            {todayPlan.map((t) => (
              <View key={t.id} style={[styles.row, t.active === true && styles.activeRow]}>
                {t.done ? <CheckCircle2 size={16} color={colors.success} /> : <Circle size={16} color={colors.faint} />}
                <View style={styles.rowBody}>
                  <Text style={[styles.rowTitle, t.done && styles.rowDone]}>{t.title}</Text>
                  <Text style={styles.rowMeta}>{t.meta}</Text>
                </View>
              </View>
            ))}
          </View>
        </Card>
      </Enter>

      <Enter delay={120}>
        <Card style={styles.card}>
          <CardTitle>Twin insight</CardTitle>
          <CardDescription>{insight.title}</CardDescription>
          <Text style={styles.insight}>{insight.body}</Text>
        </Card>
      </Enter>

      <Enter delay={160}>
        <Card style={styles.card}>
          <CardTitle>Skills</CardTitle>
          <CardDescription>From your Twin · tap Twin for evidence</CardDescription>
          <RealSkills />
        </Card>
      </Enter>

      <Enter delay={200}>
        <Card style={styles.card}>
          <View style={styles.splitHead}>
            <CardTitle>Top match</CardTitle>
            <Link href="/opportunities" accessibilityLabel="View all opportunities">
              <View style={styles.linkRow}>
                <Text style={styles.link}>All</Text>
                <ArrowRight size={13} color={colors.brand} />
              </View>
            </Link>
          </View>
          <TopMatch />
        </Card>
      </Enter>
    </Screen>
  );
}

function TopMatch() {
  const token = useAuth((s) => s.token);
  const top = useQuery({
    queryKey: ['opportunities-top'],
    queryFn: () => api.get<MatchedOpportunity[]>('/api/v1/opportunities', token),
    staleTime: 60_000,
  });
  const best = top.data?.filter((o) => o.eligible)[0];
  if (!best) {
    return <Text style={styles.sub}>Generate matches in Opportunities.</Text>;
  }
  return (
    <View>
      <Text style={styles.match}>{best.relevance}% · {best.title}</Text>
      <Text style={styles.sub}>{best.organization} · {best.type}</Text>
    </View>
  );
}

function RealSkills() {
  const twinQuery = useTwin();
  const list = twinQuery.data?.skills ?? skills.map((s) => ({ id: 0, name: s.name, confidence: s.level, band: '', evidence_confidence: '', evidence: [] as string[] }));
  return (
    <View style={styles.skills}>
      {list.map((s) => (
        <View key={s.name} style={styles.skill}>
          <View style={styles.skillHead}>
            <Text style={styles.skillName}>{s.name}</Text>
            <Text style={styles.skillPct}>{s.confidence}%</Text>
          </View>
          <Progress value={s.confidence} label={`${s.name} proficiency`} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: spacing.lg },
  goal: { color: colors.ink, fontSize: 21, fontWeight: '700', marginTop: spacing.sm },
  sub: { color: colors.muted, fontSize: 13, marginTop: 4 },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginVertical: spacing.lg },
  ringMeta: { flex: 1, gap: 8 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  streakText: { color: colors.muted, fontSize: 12 },
  plan: { marginTop: spacing.md, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 8, borderRadius: 10 },
  activeRow: { backgroundColor: colors.brandMuted },
  rowBody: { flex: 1 },
  rowTitle: { color: colors.ink, fontSize: 13.5, fontWeight: '500' },
  rowDone: { color: colors.faint, textDecorationLine: 'line-through' },
  rowMeta: { color: colors.faint, fontSize: 12, marginTop: 1 },
  insight: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  skills: { marginTop: spacing.md, gap: spacing.lg },
  skill: { gap: 6 },
  skillHead: { flexDirection: 'row', justifyContent: 'space-between' },
  skillName: { color: colors.ink, fontSize: 13.5, fontWeight: '500' },
  skillPct: { color: colors.muted, fontSize: 12 },
  splitHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  link: { color: '#B9B0FF', fontSize: 13, fontWeight: '600' },
  match: { color: colors.ink, fontSize: 14, fontWeight: '600', marginTop: 8 },
});
