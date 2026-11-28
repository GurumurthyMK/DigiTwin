'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, ChevronDown, Circle, RotateCcw, SkipForward, Sparkles, Wand2 } from 'lucide-react';
import { SectionHeader } from '@/components/shell/section-header';
import { Stagger, StaggerItem } from '@/components/motion/entrance';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress, ProgressRing } from '@/components/ui/progress';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { Tabs } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { AdaptationRecommendation, RoadmapDetail, RoadmapSummary, RoadmapTask } from '@/lib/roadmap-types';
import { DependenciesTab, TimelineTab } from './workspace-tabs';
import { cn } from '@/lib/utils';

function useRoadmap() {
  const token = useAuth((s) => s.token);
  return useQuery({
    queryKey: ['roadmap-current'],
    queryFn: () => api.get<RoadmapDetail>('/api/v1/roadmaps/current', token),
    retry: (count, err) => (err instanceof ApiError && err.status === 404 ? false : count < 1),
  });
}

const toneFor = (status: string) =>
  status === 'done' ? 'success' : status === 'active' ? 'brand' : status === 'skipped' ? 'warning' : 'neutral';

// "pending" is the API's honest state for work that has not started.
// Nothing in the trajectory is locked — the label says so.
const statusLabel = (status: string) => (status === 'pending' ? 'not started' : status);

export default function RoadmapPage() {
  const roadmapQuery = useRoadmap();

  if (roadmapQuery.isLoading) {
    return (
      <div>
        <SectionHeader eyebrow="Trajectory" title="Roadmap" />
        <div className="grid gap-4"><SkeletonCard /><SkeletonCard /></div>
      </div>
    );
  }
  if (roadmapQuery.isError) {
    const err = roadmapQuery.error;
    if (err instanceof ApiError && err.status === 404) return <GenerateEmpty />;
    return (
      <div>
        <SectionHeader eyebrow="Trajectory" title="Roadmap" />
        <ErrorState description={err.message} onRetry={() => roadmapQuery.refetch()} />
      </div>
    );
  }
  const data = roadmapQuery.data;
  if (!data) return null;
  return <RoadmapView key={data.id} roadmap={data} />;
}

function GenerateEmpty() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const generate = useMutation({
    mutationFn: () => api.post<RoadmapDetail>('/api/v1/roadmaps/generate', {}, token),
    onSuccess: (data) => {
      queryClient.setQueryData(['roadmap-current'], data);
      notify({ title: 'Roadmap generated', description: `${data.phases.length} phases · ${data.estimated_hours}h estimated.`, tone: 'success' });
    },
    onError: (e) => notify({ title: 'Generation failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  return (
    <div>
      <SectionHeader eyebrow="Trajectory" title="Roadmap" description="Your personalized path from current state to goal." />
      <EmptyState
        title="No roadmap yet"
        description="DigiTwin will decompose your goal, compare required skills against your Twin, and lay out phases, milestones and tasks — with the reasoning attached."
        actionLabel={generate.isPending ? 'Generating…' : 'Generate my roadmap'}
        onAction={() => generate.mutate()}
      />
    </div>
  );
}

function RoadmapView({ roadmap }: { roadmap: RoadmapDetail }) {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const regenerate = useMutation({
    mutationFn: () => api.post<RoadmapDetail>('/api/v1/roadmaps/generate', {}, token),
    onSuccess: (data) => {
      queryClient.setQueryData(['roadmap-current'], data);
      void queryClient.invalidateQueries({ queryKey: ['roadmap-history'] });
      notify({ title: `Roadmap v${data.version} ready`, description: 'Previous version preserved in history.', tone: 'success' });
    },
    onError: (e) => notify({ title: 'Regeneration failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });

  return (
    <div>
      <SectionHeader
        eyebrow={`Trajectory · v${roadmap.version}`}
        title={roadmap.title}
        description={`${roadmap.estimated_hours}h estimated · ${roadmap.done_minutes}/${roadmap.total_minutes} min complete · explanations attached to every phase.`}
        action={
          <>
            <Button variant="secondary" loading={regenerate.isPending} onClick={() => regenerate.mutate()}>
              <RotateCcw aria-hidden /> Regenerate
            </Button>
          </>
        }
      />
      <div className="mb-6 flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-[#11141B] p-4">
        <ProgressRing value={roadmap.progress} size={64} />
        <div className="flex-1">
          <Progress value={roadmap.progress} ariaLabel="Roadmap progress" />
          <p className="mt-1.5 text-xs text-[#9AA3B2]">{roadmap.progress}% complete · counted from finished task minutes, skipped work excluded</p>
        </div>
      </div>
      <PositionBanner roadmap={roadmap} />
      <Tabs
        defaultValue="overview"
        items={[
          { value: 'overview', label: 'Overview', content: <PhaseTimeline roadmap={roadmap} /> },
          { value: 'timeline', label: 'Timeline', content: <TimelineTab /> },
          { value: 'deps', label: 'Dependencies', content: <DependenciesTab roadmap={roadmap} /> },
          { value: 'adapt', label: 'Adaptations', content: <Adaptations /> },
          { value: 'history', label: 'History', content: <History /> },
        ]}
      />
    </div>
  );
}

function PositionBanner({ roadmap }: { roadmap: RoadmapDetail }) {
  const current = (() => {
    for (const phase of roadmap.phases) {
      const open = phase.milestones.find((m) => m.status !== 'done');
      if (open) return { phase, milestone: open };
    }
    return null;
  })();
  if (!current) {
    return (
      <p className="mb-6 rounded-2xl border border-[rgba(53,208,127,0.3)] bg-[rgba(53,208,127,0.07)] px-4 py-3 text-[13px] text-[#5FE3A1]" role="status">
        Trajectory complete — every phase is done. Generate a fresh roadmap to set the next goal.
      </p>
    );
  }
  return (
    <a
      href={`#phase-${current.phase.id}`}
      className="mb-6 flex items-center gap-3 rounded-2xl border border-[rgba(109,93,251,0.35)] bg-[rgba(109,93,251,0.1)] px-4 py-3 transition-colors hover:bg-[rgba(109,93,251,0.15)]"
      aria-label={`You are here: ${current.phase.title}, ${current.milestone.title}. Jump to it.`}
    >
      <span className="size-2 shrink-0 animate-pulse rounded-full bg-[#B9B0FF]" aria-hidden />
      <span className="text-[13px] text-white">
        <span className="font-semibold">You are here:</span> {current.phase.title} → {current.milestone.title}
      </span>
      <span className="ml-auto shrink-0 text-xs text-[#B9B0FF]">Jump ↓</span>
    </a>
  );
}

function PhaseTimeline({ roadmap }: { roadmap: RoadmapDetail }) {
  return (
    <Stagger>
      <ol className="relative flex flex-col gap-4 before:absolute before:bottom-4 before:left-[27px] before:top-4 before:w-px before:bg-white/10">
        {roadmap.phases.map((p) => (
          <StaggerItem key={p.id}>
            <li className="relative flex gap-4">
              <span className="z-10 flex size-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#171B24]">
                {p.status === 'done' ? <CheckCircle2 className="size-4 text-[#35D07F]" aria-label="Done" /> : p.status === 'active' ? <Sparkles className="size-4 text-[#B9B0FF]" aria-label="Active" /> : <Circle className="size-4 text-[#79839A]" aria-label={statusLabel(p.status)} />}
              </span>
              <PhaseCard phase={p} />
            </li>
          </StaggerItem>
        ))}
      </ol>
    </Stagger>
  );
}

function PhaseCard({ phase }: { phase: RoadmapDetail['phases'][number] }) {
  return (
    <Card className="flex-1 scroll-mt-32" id={`phase-${phase.id}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#79839A]">Phase {phase.order}</span>
        <Badge tone={toneFor(phase.status) as 'success' | 'brand' | 'neutral'}>{statusLabel(phase.status)}</Badge>
        <span className="ml-auto text-xs tabular-nums text-[#9AA3B2]">{phase.estimated_hours}h · {phase.progress}%</span>
      </div>
      <h2 className="mt-1 text-[16px] font-semibold text-white">{phase.title}</h2>
      {phase.description && <p className="mt-0.5 text-[13px] text-[#9AA3B2]">{phase.description}</p>}
      {phase.rationale && (
        <p className="mt-2.5 rounded-lg bg-[rgba(109,93,251,0.08)] px-3 py-2 text-[12.5px] leading-5 text-[#B9B0FF]">
          <span className="font-semibold">Why this phase: </span>{phase.rationale}
        </p>
      )}
      {phase.focus_skills.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Focus skills">
          {phase.focus_skills.map((s) => <Badge key={s} tone="neutral">{s}</Badge>)}
        </div>
      )}
      <div className="mt-3">
        <Progress value={phase.progress} ariaLabel={`${phase.title} progress`} />
      </div>
      <div className="mt-3 flex flex-col gap-2 border-t border-white/[0.06] pt-3">
        {phase.milestones.map((m) => <Milestone key={m.id} milestone={m} />)}
      </div>
    </Card>
  );
}

function Milestone({ milestone }: { milestone: RoadmapDetail['phases'][number]['milestones'][number] }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const doneCount = milestone.tasks.filter((t) => t.status === 'done').length;
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left"
      >
        <ChevronDown className={cn('size-4 shrink-0 text-[#79839A] transition-transform', open && 'rotate-180')} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-medium text-white">{milestone.title}</span>
          <span className="block text-xs text-[#79839A]">{doneCount}/{milestone.tasks.length} tasks · {milestone.estimated_hours}h</span>
        </span>
        <Badge tone={toneFor(milestone.status) as 'success' | 'brand' | 'neutral'}>{statusLabel(milestone.status)}</Badge>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: reduce ? 0 : 0.25 }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-1 px-2 pb-2">
              {milestone.rationale && (
                <p className="px-2 pt-1 text-xs leading-5 text-[#B9B0FF]">
                  <span className="font-semibold">Why here: </span>{milestone.rationale}
                </p>
              )}
              {milestone.tasks.map((t) => <TaskRow key={t.id} task={t} />)}
            </div>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function TaskRow({ task }: { task: RoadmapTask }) {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const patch = useMutation({
    mutationFn: (status: string) => api.patch<RoadmapDetail>(`/api/v1/roadmaps/tasks/${task.id}`, { status }, token),
    onSuccess: (data) => {
      queryClient.setQueryData(['roadmap-current'], data);
    },
    onError: (e) => notify({ title: 'Update failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  const done = task.status === 'done';
  const skipped = task.status === 'skipped';
  return (
    <li className={cn('flex items-start gap-2.5 rounded-lg px-2 py-2', patch.isPending && 'opacity-60')}>
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={`${task.title} (${task.status})`}
        disabled={patch.isPending}
        onClick={() => patch.mutate(done ? 'pending' : 'done')}
        className="mt-0.5 shrink-0 rounded-full"
      >
        {done ? <CheckCircle2 className="size-[18px] text-[#35D07F]" aria-hidden /> : <Circle className="size-[18px] text-[#79839A]" aria-hidden />}
      </button>
      <div className="min-w-0 flex-1">
        <p className={cn('text-[13px] font-medium', done ? 'text-[#79839A] line-through' : skipped ? 'text-[#79839A] italic' : 'text-white')}>{task.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#79839A]">
          <span className="rounded bg-white/[0.06] px-1.5 py-0.5">{task.kind}</span>
          <span>{task.estimated_minutes} min</span>
          {task.skill_name && <span>{task.skill_name}</span>}
          {task.depends_on_keys.length > 0 && <span>after {task.depends_on_keys.join(', ')}</span>}
        </p>
      </div>
      {skipped ? (
        <button type="button" onClick={() => patch.mutate('pending')} disabled={patch.isPending} className="shrink-0 text-xs font-medium text-[#B9B0FF] hover:text-white">
          Resume
        </button>
      ) : !done ? (
        <button type="button" onClick={() => patch.mutate('skipped')} disabled={patch.isPending} aria-label={`Skip ${task.title}`} className="shrink-0 rounded-md p-1 text-[#79839A] hover:text-white">
          <SkipForward className="size-3.5" aria-hidden />
        </button>
      ) : null}
    </li>
  );
}

function Adaptations() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const query = useQuery({
    queryKey: ['roadmap-adaptations'],
    queryFn: () => api.get<AdaptationRecommendation[]>('/api/v1/roadmaps/current/adaptations', token),
  });
  const apply = useMutation({
    mutationFn: (ids: string[]) => api.post<RoadmapDetail>('/api/v1/roadmaps/current/adaptations/apply', { recommendation_ids: ids }, token),
    onSuccess: (data) => {
      queryClient.setQueryData(['roadmap-current'], data);
      void queryClient.invalidateQueries({ queryKey: ['roadmap-adaptations'] });
      notify({ title: 'Roadmap adapted', description: 'Reinforcement added; Twin snapshot frozen.', tone: 'success' });
    },
    onError: (e) => notify({ title: 'Apply failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });

  if (query.isLoading) return <div className="grid gap-4"><SkeletonCard /></div>;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  const recs = query.data ?? [];
  if (recs.length === 0) {
    return (
      <Card>
        <CardHeader><div><CardTitle>No adaptations right now</CardTitle><CardDescription>Rules check prerequisite gaps, skipped work and capacity drift after every change.</CardDescription></div></CardHeader>
      </Card>
    );
  }
  return (
    <div className="grid gap-3">
      {recs.map((r) => (
        <Card key={r.id}>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={r.type === 'reinforcement' ? 'brand' : 'warning'}>{r.type}</Badge>
            <h3 className="flex-1 text-[14px] font-semibold text-white">{r.title}</h3>
          </div>
          <p className="mt-2 text-[13px] leading-5 text-[#9AA3B2]">{r.reason}</p>
          {r.type === 'reinforcement' && (
            <div className="mt-3">
              <Button size="sm" variant="secondary" loading={apply.isPending} onClick={() => apply.mutate([r.id])}>
                <Wand2 aria-hidden /> Apply reinforcement
              </Button>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

function History() {
  const token = useAuth((s) => s.token);
  const query = useQuery({
    queryKey: ['roadmap-history'],
    queryFn: () => api.get<RoadmapSummary[]>('/api/v1/roadmaps', token),
  });
  if (query.isLoading) return <div className="grid gap-4"><SkeletonCard /></div>;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  return (
    <ol className="flex flex-col gap-2">
      {(query.data ?? []).map((r) => (
        <li key={r.id} className="min-w-0 rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="text-[13px] font-semibold text-white">v{r.version}</span>
            <span className="min-w-0 flex-1 truncate text-[13px] text-[#9AA3B2]">{r.title}</span>
            {r.is_current && <Badge tone="brand">current</Badge>}
            <span className="text-xs tabular-nums text-[#79839A]">{r.progress}%</span>
          </div>
          {r.change_note && <p className="mt-1 text-xs leading-5 text-[#79839A]">Why it changed: {r.change_note}</p>}
        </li>
      ))}
    </ol>
  );
}
