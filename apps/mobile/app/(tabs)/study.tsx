import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ChevronRight, Circle, Flame, Sparkles } from 'lucide-react-native';
import { Screen, ScreenHeader } from '@/components/shell/screen';
import { UtilityBar } from '@/components/shell/utility-bar';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { BottomSheet } from '@/components/ui/modal';
import { Enter } from '@/components/motion/entrance';
import { useToast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { AssistResult, Consistency, StudyPlan, StudySessionItem } from '@/lib/study-types';
import { spacing, type ThemeColors } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

function useStyles() {
  const c = useColors();
  return { c, styles: useMemo(() => getStyles(c), [c]) };
}

const PLAN_KEY = ['study-current'];

function usePlan() {
  const token = useAuth((s) => s.token);
  return useQuery({
    queryKey: PLAN_KEY,
    queryFn: () => api.get<StudyPlan>('/api/v1/study/plans/current', token),
    retry: (count, err) => (err instanceof ApiError && err.status === 404 ? false : count < 1),
  });
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function Study() {
  const { styles } = useStyles();
  const planQuery = usePlan();
  const token = useAuth((s) => s.token);
  const consistencyQuery = useQuery({
    queryKey: ['study-consistency'],
    queryFn: () => api.get<Consistency>('/api/v1/study/consistency', token),
    enabled: !planQuery.isLoading && !planQuery.isError,
  });

  if (planQuery.isLoading) {
    return (
      <Screen>
        <UtilityBar />
        <ScreenHeader eyebrow="Execution" title="Today" />
        <SkeletonCard />
      </Screen>
    );
  }
  if (planQuery.isError || !planQuery.data) {
    const missing = planQuery.error instanceof ApiError && planQuery.error.status === 404;
    return (
      <Screen>
        <UtilityBar />
        <ScreenHeader eyebrow="Execution" title="Today" />
        {missing ? <GenerateEmpty /> : <ErrorState onRetry={() => planQuery.refetch()} />}
      </Screen>
    );
  }
  const plan = planQuery.data;
  const today = todayISO();
  const todaySessions = (plan.days.find((d) => d.day === today)?.sessions ?? []).filter((s) => s.status !== 'rescheduled');
  const remaining = todaySessions.filter((s) => ['planned', 'in_progress'].includes(s.derived_state));
  const remainingMin = remaining.reduce((a, s) => a + s.minutes_planned, 0);

  return (
    <Screen>
      <UtilityBar />
      <ScreenHeader
        eyebrow={`Execution · week of ${plan.week_start}`}
        title="Today"
        description={plan.missed_count > 0 ? `${plan.missed_count} missed earlier — replan to pull them forward.` : `${remainingMin} min remaining today.`}
      />
      <Enter>
        <Card>
          <View style={styles.splitHead}>
            <View>
              <CardTitle>Today · {remainingMin} min</CardTitle>
              <CardDescription>{remaining.length > 0 ? `${remaining.length} sessions left` : 'All clear'}</CardDescription>
            </View>
            <Badge tone={remaining.length > 0 ? 'brand' : 'success'} label={remaining.length > 0 ? 'active' : 'clear'} />
          </View>
          <View style={styles.list}>
            {todaySessions.length === 0 && (
              <Text style={styles.empty}>Nothing scheduled today. Rest — or replan to pull work forward.</Text>
            )}
            {todaySessions.map((s) => <TodayRow key={s.id} session={s} />)}
          </View>
        </Card>
      </Enter>
      <Enter delay={60}>
        <WeekStrip plan={plan} />
      </Enter>
      <Enter delay={100}>
        <AssistCard />
      </Enter>
      <Enter delay={140}>
        <ConsistencyCard query={consistencyQuery} />
      </Enter>
    </Screen>
  );
}

function GenerateEmpty() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const generate = useMutation({
    mutationFn: () => api.post<StudyPlan>('/api/v1/study/plans/generate', {}, token),
    onSuccess: (plan) => {
      queryClient.setQueryData(PLAN_KEY, plan);
      notify({ title: 'Week planned', description: `${plan.total_minutes} min across the week.`, tone: 'success' });
    },
    onError: (e) => notify({ title: 'Planning failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  return (
    <EmptyState
      title="No plan this week"
      description="DigiTwin distributes roadmap work across your time — dependencies, carry-over and explanations included."
      actionLabel={generate.isPending ? 'Planning…' : 'Plan my week'}
      onAction={() => generate.mutate()}
    />
  );
}

function TodayRow({ session }: { session: StudySessionItem }) {
  const { c, styles } = useStyles();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const [open, setOpen] = useState(false);
  const done = session.derived_state === 'done';
  const missed = session.derived_state === 'missed';
  const mutate = useMutation({
    mutationFn: ({ action, payload }: { action: string; payload: unknown }) =>
      api.post<StudyPlan>(`/api/v1/study/sessions/${session.id}/${action}`, payload, token),
    onSuccess: (plan) => {
      queryClient.setQueryData(PLAN_KEY, plan);
      setOpen(false);
      notify({ title: 'Session updated', description: 'Roadmap and Twin follow automatically.', tone: 'success' });
    },
    onError: (e) => notify({ title: 'Update failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${session.task_title} (${session.derived_state}). Open details`}
        onPress={() => setOpen(true)}
        style={[styles.row, missed && styles.rowMissed]}
      >
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={`Mark ${session.task_title} done`}
          accessibilityState={{ checked: done, disabled: done || mutate.isPending }}
          disabled={done || mutate.isPending}
          onPress={() => mutate.mutate({ action: 'complete', payload: {} })}
          hitSlop={10}
        >
          {done ? <CheckCircle2 size={18} color={c.success} /> : <Circle size={18} color={c.faint} />}
        </Pressable>
        <View style={styles.rowBody}>
          <Text style={[styles.rowTitle, done && styles.rowDone]} numberOfLines={1}>{session.task_title}</Text>
          <Text style={styles.rowMeta}>{session.minutes_planned} min · {session.kind}{session.skill_name ? ` · ${session.skill_name}` : ''}</Text>
        </View>
        {missed && <Badge tone="warning" label="missed" />}
        <ChevronRight size={15} color={c.faint} />
      </Pressable>
      {open && (
        <BottomSheet title={session.task_title} onClose={() => setOpen(false)}>
          <SessionSheet session={session} onAction={(action, payload) => mutate.mutate({ action, payload })} busy={mutate.isPending} />
        </BottomSheet>
      )}
    </View>
  );
}

function SessionSheet({ session, onAction, busy }: { session: StudySessionItem; onAction: (action: string, payload: unknown) => void; busy: boolean }) {
  const { c, styles } = useStyles();
  const token = useAuth((s) => s.token);
  const [actual, setActual] = useState(String(session.minutes_planned));
  const [skipReason, setSkipReason] = useState('');
  const [moveDate, setMoveDate] = useState('');
  const done = session.derived_state === 'done';
  // Full detail carries DB-linked resources for this task's skills.
  const detail = useQuery({
    queryKey: ['study-session', session.id],
    queryFn: () => api.get<StudySessionItem>(`/api/v1/study/sessions/${session.id}`, token),
  });
  const resources = detail.data?.resources ?? [];
  const explain = useMutation({
    mutationFn: () => api.post<AssistResult>('/api/v1/study/assist', { action: 'explain_task', task_id: session.roadmap_task_id }, token),
  });
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 1);
  const fallbackDate = `${nextWeek.getFullYear()}-${String(nextWeek.getMonth() + 1).padStart(2, '0')}-${String(nextWeek.getDate()).padStart(2, '0')}`;

  return (
    <View style={styles.sheet}>
      <Text style={styles.sheetMeta}>{session.minutes_planned} min · {session.kind} · {session.derived_state}</Text>
      {session.reason ? <Text style={styles.reason}>{session.reason}</Text> : null}
      <Button title={explain.isPending ? 'Reading task…' : 'Why this task?'} variant="secondary" size="sm" loading={explain.isPending} onPress={() => explain.mutate()} />
      {explain.data ? (
        <View style={styles.explain}>
          <Text style={styles.explainTitle}>{explain.data.title}</Text>
          <Text style={styles.explainBody}>{explain.data.body}</Text>
        </View>
      ) : null}
      <Text style={styles.fieldLabel}>Resources · linked to this task</Text>
      {detail.isLoading && <Text style={styles.resource}>Loading…</Text>}
      {detail.isError && (
        <Text style={styles.resource}>
          Couldn’t load resources.{' '}
          <Text style={styles.retry} onPress={() => detail.refetch()}>Try again</Text>
        </Text>
      )}
      {resources.map((r, i) => (
        <Text key={r.url ?? `${r.title}-${i}`} style={styles.resource}>· {r.title} ({r.kind} · {r.minutes} min)</Text>
      ))}
      {!detail.isLoading && !detail.isError && resources.length === 0 && (
        <Text style={styles.resource}>No linked resources yet.</Text>
      )}
      {!done && (
        <View style={styles.actions}>
          <Text style={styles.fieldLabel}>Actual minutes</Text>
          <View style={styles.inlineRow}>
            <TextInput value={actual} onChangeText={setActual} keyboardType="number-pad" style={styles.miniInput} accessibilityLabel="Actual minutes" />
            <Button title="Complete" size="sm" loading={busy} onPress={() => onAction('complete', { minutes_actual: Number(actual) || null })} />
            {session.derived_state === 'planned' && (
              <Button title="Start" size="sm" variant="secondary" loading={busy} onPress={() => onAction('start', {})} />
            )}
          </View>
          <Text style={styles.fieldLabel}>Skip with reason (optional)</Text>
          <View style={styles.inlineRow}>
            <TextInput value={skipReason} onChangeText={setSkipReason} placeholder="Why skip?" placeholderTextColor={c.faint} style={[styles.miniInput, styles.flex]} accessibilityLabel="Skip reason" />
            <Button title="Skip" size="sm" variant="ghost" loading={busy} onPress={() => onAction('skip', { reason: skipReason || null })} />
          </View>
          <Text style={styles.fieldLabel}>Move to date (YYYY-MM-DD)</Text>
          <View style={styles.inlineRow}>
            <TextInput value={moveDate} onChangeText={setMoveDate} placeholder={fallbackDate} placeholderTextColor={c.faint} style={[styles.miniInput, styles.flex]} accessibilityLabel="Move to date" />
            <Button title="Move" size="sm" variant="secondary" loading={busy} onPress={() => onAction('reschedule', { to_date: moveDate || fallbackDate })} />
          </View>
        </View>
      )}
    </View>
  );
}

function WeekStrip({ plan }: { plan: StudyPlan }) {
  const { styles } = useStyles();
  const maxUsed = Math.max(...plan.days.map((d) => d.used_minutes), 1);
  return (
    <Card style={styles.card}>
      <CardTitle>This week</CardTitle>
      <CardDescription>{plan.total_minutes} min planned</CardDescription>
      <View style={styles.strip}>
        {plan.days.map((d) => {
          const done = d.sessions.length > 0 && d.sessions.every((s) => ['done', 'skipped'].includes(s.derived_state));
          return (
            <View key={d.day} style={styles.stripCol} accessibilityLabel={`${d.day}: ${d.used_minutes} of ${d.budget_minutes} minutes`}>
              <View style={styles.stripTrack}>
                <View style={[styles.stripFill, done ? styles.stripDone : d.used_minutes > 0 ? styles.stripSome : undefined, { height: `${d.budget_minutes === 0 ? 8 : Math.max(14, Math.round((d.used_minutes / maxUsed) * 100))}%` }]} />
              </View>
              <Text style={styles.stripDay}>{['S', 'M', 'T', 'W', 'T', 'F', 'S'][new Date(`${d.day}T12:00:00`).getDay()]}</Text>
            </View>
          );
        })}
      </View>
      {plan.missed_count > 0 && <Text style={styles.missed}>{plan.missed_count} missed — replan to pull them forward.</Text>}
    </Card>
  );
}

function AssistCard() {
  const { c, styles } = useStyles();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const [shortenMin, setShortenMin] = useState('45');
  const [preview, setPreview] = useState<AssistResult | null>(null);
  const explain = useMutation({
    mutationFn: () => api.post<AssistResult>('/api/v1/study/assist', { action: 'explain_plan' }, token),
    onSuccess: (res) => notify({ title: res.title, description: res.body.slice(0, 140), tone: 'info' }),
    onError: (e) => notify({ title: 'Assist failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  const shorten = useMutation({
    mutationFn: (apply: boolean) =>
      api.post<AssistResult>('/api/v1/study/assist', { action: 'shorten_plan', minutes: Number(shortenMin) || 30, apply }, token),
    onSuccess: (res) => {
      if (res.applied) {
        void queryClient.invalidateQueries({ queryKey: PLAN_KEY });
        setPreview(null);
        notify({ title: res.title, description: 'Moved sessions keep their links.', tone: 'success' });
      } else {
        setPreview(res);
      }
    },
    onError: (e) => notify({ title: 'Assist failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  return (
    <Card style={[styles.card, styles.assist]}>
      <View style={styles.splitHead}>
        <View>
          <CardTitle>Study assistant</CardTitle>
          <CardDescription>Grounded in your plan</CardDescription>
        </View>
        <Sparkles size={16} color={c.accent} />
      </View>
      <View style={styles.assistRow}>
        <Button title="Why today?" variant="secondary" size="sm" loading={explain.isPending} onPress={() => explain.mutate()} />
      </View>
      <Text style={styles.fieldLabel}>Short day? Minutes available</Text>
      <View style={styles.inlineRow}>
        <TextInput value={shortenMin} onChangeText={setShortenMin} keyboardType="number-pad" style={[styles.miniInput, styles.flex]} accessibilityLabel="Minutes available" />
        <Button title="Preview" variant="secondary" size="sm" loading={shorten.isPending} onPress={() => shorten.mutate(false)} />
      </View>
      {preview && !preview.applied && (
        <View style={styles.preview}>
          <Text style={styles.previewTitle}>{preview.title}</Text>
          <Text style={styles.previewBody}>{preview.body}</Text>
          <Button title="Apply shortening" size="sm" loading={shorten.isPending} onPress={() => shorten.mutate(true)} />
        </View>
      )}
    </Card>
  );
}

function ConsistencyStreak({ value }: { value: number }) {
  const { c, styles } = useStyles();
  return (
    <View style={styles.streak}>
      <Flame size={15} color={c.warning} />
      <Text style={styles.streakText}>{value}</Text>
    </View>
  );
}

function ConsistencyCard({ query }: { query: { data?: Consistency | null; isLoading: boolean; isError: boolean; refetch: () => void } }) {
  const { styles } = useStyles();
  const consistency = query.data ?? null;
  if (query.isLoading) {
    return (
      <Card style={styles.card}>
        <CardTitle>Consistency</CardTitle>
        <Text style={styles.consistency}>Measuring recent momentum…</Text>
      </Card>
    );
  }
  if (query.isError || !consistency) return null;
  return (
    <Card style={styles.card}>
      <View style={styles.splitHead}>
        <View>
          <CardTitle>Consistency</CardTitle>
          <CardDescription>Finished work, not planned hours</CardDescription>
        </View>
        <ConsistencyStreak value={consistency.streak_days} />
      </View>
      <Text style={styles.consistency}>{consistency.explanation}</Text>
      <View style={styles.consRow}>
        <Progress value={Math.round(consistency.completion_rate_14d * 100)} label="14-day finish rate" />
      </View>
    </Card>
  );
}

const getStyles = (c: ThemeColors) => StyleSheet.create({
  card: { marginTop: spacing.lg },
  splitHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  list: { marginTop: spacing.md, gap: 8 },
  empty: { color: c.faint, fontSize: 13, textAlign: 'center', paddingVertical: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: c.borderSubtle, borderRadius: 12, padding: 12, backgroundColor: c.wash },
  rowMissed: { borderColor: c.warning, backgroundColor: c.warningMuted },
  rowBody: { flex: 1 },
  rowTitle: { color: c.ink, fontSize: 13.5, fontWeight: '500' },
  rowDone: { color: c.faint, textDecorationLine: 'line-through' },
  rowMeta: { color: c.faint, fontSize: 12, marginTop: 2 },
  retry: { color: c.brandText, fontWeight: '600' },
  sheet: { gap: 10 },
  sheetMeta: { color: c.muted, fontSize: 12.5 },
  reason: { color: c.brandText, fontSize: 13 },
  fieldLabel: { color: c.muted, fontSize: 12.5, fontWeight: '500', marginTop: 4 },
  explain: { backgroundColor: c.accentMuted, borderRadius: 10, padding: 12 },
  explainTitle: { color: c.ink, fontSize: 13.5, fontWeight: '600' },
  explainBody: { color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  resource: { color: c.muted, fontSize: 12.5, lineHeight: 19 },
  actions: { gap: 8, borderTopWidth: 1, borderTopColor: c.borderSubtle, paddingTop: 12, marginTop: 4 },
  inlineRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  miniInput: { height: 42, borderRadius: 10, borderWidth: 1, borderColor: c.borderDefault, backgroundColor: c.wash, paddingHorizontal: 12, color: c.ink, fontSize: 14, minWidth: 90 },
  flex: { flex: 1 },
  strip: { flexDirection: 'row', gap: 6, marginTop: spacing.md },
  stripCol: { flex: 1, alignItems: 'center', gap: 4 },
  stripTrack: { height: 64, width: '100%', borderRadius: 6, backgroundColor: c.wash, justifyContent: 'flex-end', padding: 3 },
  stripFill: { width: '100%', borderRadius: 4, backgroundColor: c.track },
  stripSome: { backgroundColor: c.brand },
  stripDone: { backgroundColor: c.success },
  stripDay: { color: c.faint, fontSize: 10 },
  missed: { color: c.warning, fontSize: 12, marginTop: 8 },
  assist: { borderColor: c.accentMuted },
  assistRow: { marginTop: spacing.md, flexDirection: 'row' },
  preview: { marginTop: spacing.md, borderWidth: 1, borderColor: c.borderDefault, borderRadius: 10, padding: 12, gap: 8 },
  previewTitle: { color: c.ink, fontSize: 13.5, fontWeight: '600' },
  previewBody: { color: c.muted, fontSize: 13, lineHeight: 19 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  streakText: { color: c.ink, fontSize: 14, fontWeight: '700' },
  consistency: { color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  consRow: { marginTop: spacing.md },
});
