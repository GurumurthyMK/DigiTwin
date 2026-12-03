import { useMemo } from 'react';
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
import { useTwin } from '@/lib/query';
import { useAuth } from '@/lib/auth-store';
import { api, ApiError } from '@/lib/api';
import type { MatchedOpportunity } from '@/lib/ecosystem-types';
import type { RoadmapDetail } from '@/lib/roadmap-types';
import type { StudyPlan } from '@/lib/study-types';
import type { TwinAggregate } from '@/lib/twin-types';
import { spacing, type ThemeColors } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

function useStyles() {
  const c = useColors();
  return { c, styles: useMemo(() => getStyles(c), [c]) };
}

function GoalHero() {
  const { styles } = useStyles();
  const token = useAuth((s) => s.token);
  const twinQuery = useTwin();
  // The ring reflects real roadmap completion; until a roadmap exists it falls
  // back to capacity coverage, labelled so it is never mistaken for progress.
  const roadmap = useQuery({
    queryKey: ['roadmap-current'],
    queryFn: () => api.get<RoadmapDetail>('/api/v1/roadmaps/current', token),
    enabled: !!token,
    retry: (count, err) => (err instanceof ApiError && err.status === 404 ? false : count < 1),
  });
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
        <Text style={styles.goal}>Complete setup to set a goal</Text>
        <Text style={styles.sub}>Onboarding takes about two minutes.</Text>
        <Link href="/(onboarding)/onboarding" asChild>
          <Button title="Start setup" />
        </Link>
      </GlassCard>
    );
  }
  // The ring reflects real roadmap completion. Until a roadmap exists it stays
  // empty and says so — capacity coverage lives in the bar below.
  const coverageRaw = twin.pace.required_weekly_hours > 0
    ? (twin.weekly_capacity_hours / twin.pace.required_weekly_hours) * 100
    : 0;
  const roadmapProgress = roadmap.data ? Math.round(roadmap.data.progress) : null;
  const ringValue = roadmapProgress ?? 0;
  const roleFirst = goal.target_role.trim().charAt(0).toLowerCase();
  const article = ['a', 'e', 'i', 'o', 'u'].includes(roleFirst) ? 'an' : 'a';
  return (
    <GlassCard>
      <Badge tone="brand" label="Current goal" />
      <Text style={styles.goal}>Become {article} {goal.target_role}</Text>
      <Text style={styles.sub}>{goal.timeline_months}-month timeline · {twin.weekly_capacity_hours}h/week · Twin {twin.stage} from your onboarding</Text>
      <View style={styles.ringRow}>
        <ProgressRing
          value={ringValue}
          label={roadmapProgress !== null ? `Roadmap progress: ${ringValue}% complete` : 'No roadmap yet'}
        />
        <View style={styles.ringMeta}>
          <Progress value={Math.min(100, coverageRaw)} label="Capacity versus required pace" />
          <Text style={styles.streakText}>
            {twin.weekly_capacity_hours}h/wk vs ~{twin.pace.required_weekly_hours}h/wk needed · {Math.round(coverageRaw)}% of required pace
          </Text>
          <Text style={styles.streakText}>
            {roadmap.data
              ? `${roadmap.data.done_minutes} of ${roadmap.data.total_minutes} planned min complete`
              : 'No roadmap yet — generate one to track progress.'}
          </Text>
        </View>
      </View>
      <Link href="/(tabs)/study" asChild>
        <Button title="Continue studying" />
      </Link>
    </GlassCard>
  );
}

export default function Home() {
  const { styles } = useStyles();
  const user = useAuth((s) => s.user);
  const firstName = user?.display_name?.split(' ')[0] ?? 'there';
  return (
    <Screen>
      <UtilityBar />
      <ScreenHeader
        eyebrow="Daily command center"
        title={`Welcome back, ${firstName}.`}
        description="Your Twin, today's focus, and what needs attention."
      />

      <Enter>
        <GoalHero />
      </Enter>

      <Enter delay={60}>
        <Card style={styles.card}>
          <CardTitle>Up next</CardTitle>
          <CardDescription>Live from your study week</CardDescription>
          <HomeToday />
        </Card>
      </Enter>

      <Enter delay={120}>
        <Card style={styles.card}>
          <CardTitle>Twin insight</CardTitle>
          <HomeInsight />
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
                <ArrowRight size={13} color={styles.link.color as string} />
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
  const { styles } = useStyles();
  const token = useAuth((s) => s.token);
  const top = useQuery({
    queryKey: ['opportunities-top'],
    queryFn: () => api.get<MatchedOpportunity[]>('/api/v1/opportunities', token),
    staleTime: 60_000,
  });
  const best = top.data?.filter((o) => o.eligible)[0];
  if (top.isLoading) {
    return <Text style={styles.sub}>Finding your top match…</Text>;
  }
  if (top.isError) {
    return (
      <Text style={styles.sub}>
        Couldn’t load matches.{' '}
        <Text style={styles.retry} onPress={() => top.refetch()}>Try again</Text>
      </Text>
    );
  }
  if (!best) {
    return <Text style={styles.sub}>New matches appear in Opportunities.</Text>;
  }
  return (
    <View>
      <Text style={styles.match}>{best.relevance}% · {best.title}</Text>
      <Text style={styles.sub}>{best.organization} · {best.type}</Text>
    </View>
  );
}

function HomeToday() {
  const { c, styles } = useStyles();
  const token = useAuth((s) => s.token);
  const plan = useQuery({
    queryKey: ['study-current'],
    queryFn: () => api.get<StudyPlan>('/api/v1/study/plans/current', token),
    retry: 1,
  });
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const sessions = (plan.data?.days.find((x) => x.day === today)?.sessions ?? [])
    .filter((s) => s.status !== 'rescheduled')
    .slice(0, 4);
  if (plan.isLoading) return <Text style={styles.rowMeta}>Loading today…</Text>;
  if (plan.isError) {
    return (
      <Text style={styles.rowMeta}>
        Couldn’t load today’s plan.{' '}
        <Text style={styles.retry} onPress={() => plan.refetch()}>Try again</Text>
      </Text>
    );
  }
  if (sessions.length === 0) {
    return <Text style={styles.rowMeta}>Nothing scheduled — plan a week to fill this space.</Text>;
  }
  return (
    <View style={styles.plan}>
      {sessions.map((t) => {
        const done = t.derived_state === 'done';
        return (
          <View key={t.id} style={styles.row}>
            {done ? <CheckCircle2 size={16} color={c.success} /> : <Circle size={16} color={c.faint} />}
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, done && styles.rowDone]} numberOfLines={1}>{t.task_title}</Text>
              <Text style={styles.rowMeta}>{t.minutes_planned} min · {t.derived_state.replace('_', ' ')}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function HomeInsight() {
  const { styles } = useStyles();
  const token = useAuth((s) => s.token);
  const twin = useQuery({
    queryKey: ['twin'],
    queryFn: () => api.get<TwinAggregate>('/api/v1/twin', token),
    retry: 1,
  });
  const pace = twin.data?.twin.pace;
  if (twin.isLoading) return <Text style={styles.rowMeta}>Reading your Twin…</Text>;
  if (twin.isError) {
    return (
      <Text style={styles.rowMeta}>
        Couldn’t load this insight.{' '}
        <Text style={styles.retry} onPress={() => twin.refetch()}>Try again</Text>
      </Text>
    );
  }
  if (!pace) return <Text style={styles.rowMeta}>Complete setup to unlock insights.</Text>;
  return (
    <View>
      <Text style={[styles.rowTitle, { marginBottom: 4 }]}>
        {pace.verdict === 'on_track' ? 'Pace looks sustainable' : 'Pace is tight — focus matters most'}
      </Text>
      <Text style={styles.insight} numberOfLines={3}>{pace.explanation}</Text>
    </View>
  );
}

function RealSkills() {
  const { styles } = useStyles();
  const twinQuery = useTwin();
  const list = twinQuery.data?.skills ?? [];
  if (twinQuery.isLoading) return <Text style={styles.rowMeta}>Loading skills…</Text>;
  if (twinQuery.isError) {
    return (
      <Text style={styles.rowMeta}>
        Couldn’t load skills.{' '}
        <Text style={styles.retry} onPress={() => twinQuery.refetch()}>Try again</Text>
      </Text>
    );
  }
  if (list.length === 0) {
    return <Text style={styles.rowMeta}>No tracked skills yet — they appear after onboarding builds your Twin.</Text>;
  }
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

const getStyles = (c: ThemeColors) => StyleSheet.create({
  card: { marginTop: spacing.lg },
  goal: { color: c.ink, fontSize: 21, fontWeight: '700', marginTop: spacing.sm },
  sub: { color: c.muted, fontSize: 13, marginTop: 4 },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginVertical: spacing.lg },
  ringMeta: { flex: 1, gap: 8 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  streakText: { color: c.muted, fontSize: 12 },
  plan: { marginTop: spacing.md, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 8, borderRadius: 10 },
  activeRow: { backgroundColor: c.brandMuted },
  rowBody: { flex: 1 },
  rowTitle: { color: c.ink, fontSize: 13.5, fontWeight: '500' },
  rowDone: { color: c.faint, textDecorationLine: 'line-through' },
  rowMeta: { color: c.faint, fontSize: 12, marginTop: 1 },
  retry: { color: c.brandText, fontWeight: '600' },
  insight: { color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  skills: { marginTop: spacing.md, gap: spacing.lg },
  skill: { gap: 6 },
  skillHead: { flexDirection: 'row', justifyContent: 'space-between' },
  skillName: { color: c.ink, fontSize: 13.5, fontWeight: '500' },
  skillPct: { color: c.muted, fontSize: 12 },
  splitHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  link: { color: c.brandText, fontSize: 13, fontWeight: '600' },
  match: { color: c.ink, fontSize: 14, fontWeight: '600', marginTop: 8 },
});
