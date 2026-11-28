import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ChevronDown, Circle, Sparkles, Wand2 } from 'lucide-react-native';
import { Screen, ScreenHeader } from '@/components/shell/screen';
import { UtilityBar } from '@/components/shell/utility-bar';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress, ProgressRing } from '@/components/ui/progress';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { SegmentedControl } from '@/components/ui/tabs';
import { Enter } from '@/components/motion/entrance';
import { useToast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { AdaptationRecommendation, RoadmapDetail, RoadmapTask } from '@/lib/roadmap-types';
import { spacing, type ThemeColors } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

function useStyles() {
  const c = useColors();
  return { c, styles: useMemo(() => getStyles(c), [c]) };
}

function useRoadmap() {
  const token = useAuth((s) => s.token);
  return useQuery({
    queryKey: ['roadmap-current'],
    queryFn: () => api.get<RoadmapDetail>('/api/v1/roadmaps/current', token),
    retry: (count, err) => (err instanceof ApiError && err.status === 404 ? false : count < 1),
  });
}

type Scope = 'phases' | 'adapt';

// "pending" is the API's honest state for work that has not started.
// Nothing in the trajectory is locked — the label says so.
const statusLabel = (status: string) => (status === 'pending' ? 'not started' : status);

export default function Roadmap() {
  const { styles } = useStyles();
  const [scope, setScope] = useState<Scope>('phases');
  const roadmapQuery = useRoadmap();

  if (roadmapQuery.isLoading) {
    return (
      <Screen>
        <UtilityBar />
        <ScreenHeader eyebrow="Trajectory" title="Roadmap" />
        <SkeletonCard />
      </Screen>
    );
  }
  if (roadmapQuery.isError) {
    const missing = roadmapQuery.error instanceof ApiError && roadmapQuery.error.status === 404;
    return (
      <Screen>
        <UtilityBar />
        <ScreenHeader eyebrow="Trajectory" title="Roadmap" />
        {missing ? <GenerateEmpty /> : <ErrorState onRetry={() => roadmapQuery.refetch()} />}
      </Screen>
    );
  }
  const data = roadmapQuery.data;
  if (!data) return null;

  return (
    <Screen>
      <UtilityBar />
      <ScreenHeader
        eyebrow={`Trajectory · ${data.generator} · v${data.version}`}
        title={data.title}
        description={`${data.estimated_hours}h estimated · ${data.done_minutes}/${data.total_minutes} min complete.`}
      />
      <Card>
        <View style={styles.progressRow}>
          <ProgressRing value={data.progress} size={60} />
          <View style={styles.progressMeta}>
            <Progress value={data.progress} label="Roadmap progress" />
            <Text style={styles.progressText}>{data.progress}% · skipped work excluded</Text>
          </View>
        </View>
        <RegenerateButton />
      </Card>
      <View style={styles.tabs}>
        <SegmentedControl
          label="Roadmap view"
          value={scope}
          onChange={setScope}
          options={[
            { value: 'phases', label: 'Phases' },
            { value: 'adapt', label: 'Adaptations' },
          ]}
        />
      </View>
      {scope === 'phases' ? (
        <View style={styles.list}>
          {data.phases.map((p, i) => (
            <Enter key={p.id} delay={i * 50}>
              <PhaseCard phase={p} />
            </Enter>
          ))}
        </View>
      ) : (
        <Adaptations />
      )}
    </Screen>
  );
}

function GenerateEmpty() {
  const { styles } = useStyles();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const generate = useMutation({
    mutationFn: () => api.post<RoadmapDetail>('/api/v1/roadmaps/generate', {}, token),
    onSuccess: (roadmap) => {
      queryClient.setQueryData(['roadmap-current'], roadmap);
      notify({ title: 'Roadmap generated', description: `${roadmap.phases.length} phases · ${roadmap.estimated_hours}h.`, tone: 'success' });
    },
    onError: (e) => notify({ title: 'Generation failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  return (
    <View style={styles.emptyWrap}>
      <EmptyState
        title="No roadmap yet"
        description="DigiTwin decomposes your goal against your Twin and lays out phases, milestones and tasks — with reasoning attached."
        actionLabel={generate.isPending ? 'Generating…' : 'Generate my roadmap'}
        onAction={() => generate.mutate()}
      />
    </View>
  );
}

function RegenerateButton() {
  const { styles } = useStyles();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const regenerate = useMutation({
    mutationFn: () => api.post<RoadmapDetail>('/api/v1/roadmaps/generate', {}, token),
    onSuccess: (roadmap) => {
      queryClient.setQueryData(['roadmap-current'], roadmap);
      notify({ title: `Roadmap v${roadmap.version} ready`, description: 'Previous version preserved.', tone: 'success' });
    },
    onError: (e) => notify({ title: 'Regeneration failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  return (
    <View style={styles.regen}>
      <Button title={regenerate.isPending ? 'Regenerating…' : 'Regenerate'} variant="secondary" size="sm" loading={regenerate.isPending} onPress={() => regenerate.mutate()} />
    </View>
  );
}

function PhaseCard({ phase }: { phase: RoadmapDetail['phases'][number] }) {
  const { c, styles } = useStyles();
  const [openMilestone, setOpenMilestone] = useState<number | null>(null);
  return (
    <Card>
      <View style={styles.phaseHead}>
        {phase.status === 'done' ? (
          <CheckCircle2 size={17} color={c.success} />
        ) : phase.status === 'active' ? (
          <Sparkles size={17} color={c.brand} />
        ) : (
          <Circle size={17} color={c.faint} />
        )}
        <View style={styles.phaseBody}>
          <Text style={styles.phaseKicker}>Phase {phase.order}</Text>
          <Text style={styles.phaseTitle}>{phase.title}</Text>
          {phase.description ? <Text style={styles.phaseMeta}>{phase.description}</Text> : null}
        </View>
        <Badge tone={phase.status === 'done' ? 'success' : phase.status === 'active' ? 'brand' : 'neutral'} label={statusLabel(phase.status)} />
      </View>
      {phase.rationale ? (
        <View style={styles.rationale}>
          <Text style={styles.rationaleText}><Text style={styles.strong}>Why this phase: </Text>{phase.rationale}</Text>
        </View>
      ) : null}
      <View style={styles.bar}>
        <Progress value={phase.progress} label={`${phase.title} progress`} />
        <Text style={styles.barMeta}>{phase.estimated_hours}h · {phase.progress}%</Text>
      </View>
      <View style={styles.milestones}>
        {phase.milestones.map((m) => {
          const open = openMilestone === m.id;
          const doneCount = m.tasks.filter((t) => t.status === 'done').length;
          return (
            <View key={m.id} style={styles.milestone}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${m.title}, ${doneCount} of ${m.tasks.length} tasks done`}
                accessibilityState={{ expanded: open }}
                onPress={() => setOpenMilestone(open ? null : m.id)}
                style={styles.milestoneHead}
              >
                <ChevronDown size={15} color={c.faint} style={open ? styles.rotated : undefined} />
                <View style={styles.milestoneBody}>
                  <Text style={styles.milestoneTitle}>{m.title}</Text>
                  <Text style={styles.milestoneMeta}>{doneCount}/{m.tasks.length} · {m.estimated_hours}h</Text>
                </View>
              </Pressable>
              {open && (
                <View style={styles.tasks}>
                  {m.rationale ? <Text style={styles.milestoneWhy}>Why here: {m.rationale}</Text> : null}
                  {m.tasks.map((t) => <TaskRow key={t.id} task={t} />)}
                </View>
              )}
            </View>
          );
        })}
      </View>
    </Card>
  );
}

function TaskRow({ task }: { task: RoadmapTask }) {
  const { c, styles } = useStyles();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const patch = useMutation({
    mutationFn: (status: string) => api.patch<RoadmapDetail>(`/api/v1/roadmaps/tasks/${task.id}`, { status }, token),
    onSuccess: (roadmap) => queryClient.setQueryData(['roadmap-current'], roadmap),
    onError: (e) => notify({ title: 'Update failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  const done = task.status === 'done';
  return (
    <View style={styles.task}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`${task.title} (${task.status})`}
        accessibilityState={{ checked: done, disabled: patch.isPending }}
        disabled={patch.isPending}
        onPress={() => patch.mutate(done ? 'pending' : 'done')}
        hitSlop={8}
      >
        {done ? <CheckCircle2 size={18} color={c.success} /> : <Circle size={18} color={c.faint} />}
      </Pressable>
      <View style={styles.taskBody}>
        <Text style={[styles.taskTitle, done && styles.taskDone]}>{task.title}</Text>
        <Text style={styles.taskMeta}>
          {task.kind} · {task.estimated_minutes} min{task.skill_name ? ` · ${task.skill_name}` : ''}
          {task.depends_on_keys.length > 0 ? ` · after ${task.depends_on_keys.join(', ')}` : ''}
        </Text>
      </View>
      {!done && task.status !== 'skipped' && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Skip ${task.title}`} onPress={() => patch.mutate('skipped')} hitSlop={8}>
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      )}
      {task.status === 'skipped' && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Resume ${task.title}`} onPress={() => patch.mutate('pending')} hitSlop={8}>
          <Text style={styles.resume}>Resume</Text>
        </Pressable>
      )}
    </View>
  );
}

function Adaptations() {
  const { styles } = useStyles();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const query = useQuery({
    queryKey: ['roadmap-adaptations'],
    queryFn: () => api.get<AdaptationRecommendation[]>('/api/v1/roadmaps/current/adaptations', token),
  });
  const apply = useMutation({
    mutationFn: (ids: string[]) => api.post<RoadmapDetail>('/api/v1/roadmaps/current/adaptations/apply', { recommendation_ids: ids }, token),
    onSuccess: (roadmap) => {
      queryClient.setQueryData(['roadmap-current'], roadmap);
      void queryClient.invalidateQueries({ queryKey: ['roadmap-adaptations'] });
      notify({ title: 'Roadmap adapted', description: 'Reinforcement added.', tone: 'success' });
    },
    onError: (e) => notify({ title: 'Apply failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  if (query.isLoading) return <SkeletonCard />;
  if (query.isError || !query.data) return <ErrorState onRetry={() => query.refetch()} />;
  if (query.data.length === 0) {
    return (
      <Card>
        <CardTitle>No adaptations right now</CardTitle>
        <CardDescription>Rules check prerequisite gaps, skipped work and capacity drift.</CardDescription>
      </Card>
    );
  }
  return (
    <View style={styles.list}>
      {query.data.map((r) => (
        <Card key={r.id}>
          <Badge tone={r.type === 'reinforcement' ? 'brand' : 'warning'} label={r.type} />
          <Text style={styles.recTitle}>{r.title}</Text>
          <Text style={styles.recReason}>{r.reason}</Text>
          {r.type === 'reinforcement' && (
            <View style={styles.regen}>
              <Button title="Apply reinforcement" variant="secondary" size="sm" loading={apply.isPending} onPress={() => apply.mutate([r.id])} />
            </View>
          )}
        </Card>
      ))}
    </View>
  );
}

const getStyles = (c: ThemeColors) => StyleSheet.create({
  list: { gap: spacing.md, marginTop: spacing.lg },
  tabs: { marginTop: spacing.lg },
  emptyWrap: { marginTop: spacing.lg },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  progressMeta: { flex: 1, gap: 6 },
  progressText: { color: c.muted, fontSize: 12 },
  regen: { marginTop: spacing.md },
  phaseHead: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  phaseBody: { flex: 1 },
  phaseKicker: { color: c.faint, fontSize: 11, fontWeight: '600', textTransform: 'uppercase' },
  phaseTitle: { color: c.ink, fontSize: 16, fontWeight: '600', marginTop: 2 },
  phaseMeta: { color: c.muted, fontSize: 13, marginTop: 2 },
  rationale: { marginTop: 10, backgroundColor: c.brandMuted, borderRadius: 8, padding: 10 },
  rationaleText: { color: c.brandText, fontSize: 12.5, lineHeight: 18 },
  strong: { fontWeight: '700' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  barMeta: { color: c.muted, fontSize: 12 },
  milestones: { marginTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: c.borderSubtle, paddingTop: 10 },
  milestone: { borderWidth: 1, borderColor: c.borderSubtle, borderRadius: 10, backgroundColor: c.wash },
  milestoneHead: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  milestoneBody: { flex: 1 },
  milestoneTitle: { color: c.ink, fontSize: 13.5, fontWeight: '500' },
  milestoneWhy: { color: c.brandText, fontSize: 12, lineHeight: 17, marginBottom: 6 },
  milestoneMeta: { color: c.faint, fontSize: 12, marginTop: 1 },
  rotated: { transform: [{ rotate: '180deg' }] },
  tasks: { paddingHorizontal: 6, paddingBottom: 6, gap: 2 },
  task: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 8, paddingHorizontal: 6 },
  taskBody: { flex: 1 },
  taskTitle: { color: c.ink, fontSize: 13.5, fontWeight: '500' },
  taskDone: { color: c.faint, textDecorationLine: 'line-through' },
  taskMeta: { color: c.faint, fontSize: 12, marginTop: 2 },
  skip: { color: c.faint, fontSize: 12 },
  resume: { color: c.brandText, fontSize: 12, fontWeight: '600' },
  recTitle: { color: c.ink, fontSize: 14, fontWeight: '600', marginTop: 8 },
  recReason: { color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 6 },
});
