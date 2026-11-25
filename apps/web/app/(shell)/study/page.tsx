'use client';

import { Suspense, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, ChevronRight, Circle, Flame, History, Play, RotateCcw, Sparkles, Wand2 } from 'lucide-react';
import { SectionHeader } from '@/components/shell/section-header';
import { PageEnter, Stagger, StaggerItem } from '@/components/motion/entrance';
import { Tabs } from '@/components/ui/tabs';
import { useUrlTab } from '@/hooks/use-url-tab';
import { PlansTab, WeekGrid } from './workspace';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { BottomSheet, Modal } from '@/components/ui/modal';
import { Progress } from '@/components/ui/progress';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { useToast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { AssistResult, Consistency, StudyPlan, StudySessionItem } from '@/lib/study-types';
import { cn } from '@/lib/utils';

const PLAN_KEY = ['study-current'];

function usePlan() {
  const token = useAuth((s) => s.token);
  return useQuery({
    queryKey: PLAN_KEY,
    queryFn: () => api.get<StudyPlan>('/api/v1/study/plans/current', token),
    retry: (count, err) => (err instanceof ApiError && err.status === 404 ? false : count < 1),
  });
}

function useConsistency(enabled: boolean) {
  const token = useAuth((s) => s.token);
  return useQuery({
    queryKey: ['study-consistency'],
    queryFn: () => api.get<Consistency>('/api/v1/study/consistency', token),
    enabled,
  });
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function StudyPage() {
  const planQuery = usePlan();
  const consistencyQuery = useConsistency(!planQuery.isLoading && !planQuery.isError);

  if (planQuery.isLoading) {
    return (
      <div>
        <SectionHeader eyebrow="Execution" title="Study" />
        <div className="grid gap-4"><SkeletonCard /><SkeletonCard /></div>
      </div>
    );
  }
  if (planQuery.isError) {
    const err = planQuery.error;
    if (err instanceof ApiError && err.status === 404) return <GenerateEmpty />;
    return (
      <div>
        <SectionHeader eyebrow="Execution" title="Study" />
        <ErrorState description={err.message} onRetry={() => planQuery.refetch()} />
      </div>
    );
  }
  const plan = planQuery.data;
  if (!plan) return null;
  return <StudyView plan={plan} consistency={consistencyQuery.data ?? null} />;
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
    <div>
      <SectionHeader eyebrow="Execution" title="Study" description="Daily and weekly plans generated from your roadmap and time." />
      <EmptyState
        title="No plan this week"
        description="DigiTwin distributes roadmap work across your available time — respecting dependencies, carrying over unfinished work, and explaining every choice."
        actionLabel={generate.isPending ? 'Planning…' : 'Plan my week'}
        onAction={() => generate.mutate()}
      />
    </div>
  );
}

function StudyView({ plan, consistency }: { plan: StudyPlan; consistency: Consistency | null }) {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);

  const regenerate = useMutation({
    mutationFn: () => api.post<StudyPlan>('/api/v1/study/plans/generate', {}, token),
    onSuccess: (p) => {
      queryClient.setQueryData(PLAN_KEY, p);
      notify({ title: 'Week replanned', description: 'Carry-over pulled forward in dependency order.', tone: 'success' });
    },
    onError: (e) => notify({ title: 'Replan failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  return (
    <Suspense fallback={null}>
      <StudyTabs plan={plan} consistency={consistency} regeneratePending={regenerate.isPending} onRegenerate={() => regenerate.mutate()} />
    </Suspense>
  );
}

function StudyTabs({ plan, consistency, regeneratePending, onRegenerate }: {
  plan: StudyPlan;
  consistency: Consistency | null;
  regeneratePending: boolean;
  onRegenerate: () => void;
}) {
  const today = todayISO();
  const todayDay = plan.days.find((d) => d.day === today);
  const todaySessions = (todayDay?.sessions ?? []).filter((s) => !['rescheduled'].includes(s.status));
  const remaining = todaySessions.filter((s) => ['planned', 'in_progress'].includes(s.derived_state));
  const remainingMin = remaining.reduce((a, s) => a + s.minutes_planned, 0);
  const [tab, setTab] = useUrlTab('today', ['today', 'week', 'plans']);
  return (
    <div>
      <SectionHeader
        eyebrow={`Execution · week of ${plan.week_start}`}
        title="Study workspace"
        description={plan.missed_count > 0 ? `${plan.missed_count} missed earlier this week — replan to pull them forward.` : plan.explanation}
        action={<Button variant="secondary" loading={regeneratePending} onClick={onRegenerate}><RotateCcw aria-hidden /> Replan week</Button>}
      />
      <Tabs
        value={tab}
        onValueChange={setTab}
        items={[
          { value: 'today', label: 'Today', content: <TodayPanel plan={plan} consistency={consistency} todaySessions={todaySessions} todayDay={todayDay} remaining={remaining} remainingMin={remainingMin} /> },
          { value: 'week', label: 'Week', content: <WeekGrid plan={plan} renderRow={(s) => <TodayRow session={s} />} /> },
          { value: 'plans', label: 'Plans', content: <PlansTab onRegenerated={() => setTab('today')} /> },
        ]}
      />
    </div>
  );
}

function TodayPanel({ plan, consistency, todaySessions, todayDay, remaining, remainingMin }: {
  plan: StudyPlan;
  consistency: Consistency | null;
  todaySessions: StudySessionItem[];
  todayDay: StudyPlan['days'][number] | undefined;
  remaining: StudySessionItem[];
  remainingMin: number;
}) {
  return (
      <Stagger>
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-3">
            <StaggerItem>
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Today · {remainingMin} min remaining</CardTitle>
                    <CardDescription>{todayDay?.explanation ?? 'No sessions today.'}</CardDescription>
                  </div>
                  <Badge tone={remaining.length > 0 ? 'brand' : 'success'}>{remaining.length > 0 ? `${remaining.length} left` : 'clear'}</Badge>
                </CardHeader>
                {todaySessions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-[13px] text-[#79839A]">
                    Nothing scheduled today. Enjoy the rest — or replan to pull work forward.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {todaySessions.map((s) => <TodayRow key={s.id} session={s} />)}
                  </ul>
                )}
              </Card>
            </StaggerItem>
            <StaggerItem>
              <AssistCard />
            </StaggerItem>
          </div>
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
            <StaggerItem>
              <WeekStrip plan={plan} />
            </StaggerItem>
            <StaggerItem>
              <ConsistencyCard consistency={consistency} />
            </StaggerItem>
          </div>
        </div>
      </Stagger>
  );
}

function TodayRow({ session }: { session: StudySessionItem }) {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const [detailOpen, setDetailOpen] = useState(false);
  const derived = session.derived_state;
  const done = derived === 'done';
  const skipped = derived === 'skipped';
  const missed = derived === 'missed';

  const mutateStatus = useMutation({
    mutationFn: ({ action, payload }: { action: string; payload: unknown }) =>
      api.post<StudyPlan>(`/api/v1/study/sessions/${session.id}/${action}`, payload, token),
    onSuccess: (plan) => queryClient.setQueryData(PLAN_KEY, plan),
    onError: (e) => notify({ title: 'Update failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });

  return (
    <li className={cn('rounded-xl border p-3.5', missed ? 'border-[rgba(255,184,77,0.3)] bg-[rgba(255,184,77,0.05)]' : 'border-white/[0.06] bg-white/[0.02]')}>
      <div className="flex items-center gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={`${session.task_title} (${derived})`}
          disabled={done || skipped || mutateStatus.isPending}
          onClick={() => mutateStatus.mutate({ action: 'complete', payload: {} })}
          className="shrink-0 rounded-full disabled:cursor-default"
        >
          {done ? <CheckCircle2 className="size-[18px] text-[#35D07F]" aria-hidden /> : <Circle className="size-[18px] text-[#79839A]" aria-hidden />}
        </button>
        <button type="button" onClick={() => setDetailOpen(true)} className="min-w-0 flex-1 text-left">
          <span className={cn('block truncate text-[13.5px] font-medium', done ? 'text-[#79839A] line-through' : 'text-white')}>{session.task_title}</span>
          <span className="mt-0.5 block truncate text-xs text-[#79839A]">
            {session.minutes_planned} min · {session.kind}{session.skill_name ? ` · ${session.skill_name}` : ''}{session.reason ? ` · ${session.reason}` : ''}
          </span>
        </button>
        {missed && <Badge tone="warning">missed</Badge>}
        {session.derived_state === 'in_progress' && <Badge tone="accent">active</Badge>}
        <ChevronRight className="size-4 shrink-0 text-[#79839A]" aria-hidden />
      </div>
      <SessionDetailSheet session={session} open={detailOpen} onOpenChange={setDetailOpen} />
    </li>
  );
}

function SessionDetailSheet({ session, open, onOpenChange }: { session: StudySessionItem; open: boolean; onOpenChange: (v: boolean) => void }) {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const [skipReason, setSkipReason] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [actual, setActual] = useState(String(session.minutes_planned));

  const done = session.derived_state === 'done';
  // Full detail carries linked learning resources (DB-backed since Phase 8).
  const detailQuery = useQuery({
    queryKey: ['study-session', session.id],
    queryFn: () => api.get<StudySessionItem>(`/api/v1/study/sessions/${session.id}`, token),
    enabled: open,
  });
  const resources = detailQuery.data?.resources ?? [];
  const explain = useMutation({
    mutationFn: () => api.post<AssistResult>('/api/v1/study/assist', { action: 'explain_task', task_id: session.roadmap_task_id }, token),
  });
  const act = useMutation({
    mutationFn: ({ action, payload }: { action: string; payload: unknown }) =>
      api.post<StudyPlan>(`/api/v1/study/sessions/${session.id}/${action}`, payload, token),
    onSuccess: (plan) => {
      queryClient.setQueryData(PLAN_KEY, plan);
      onOpenChange(false);
      notify({ title: 'Session updated', description: 'Roadmap and Twin evidence follow automatically.', tone: 'success' });
    },
    onError: (e) => notify({ title: 'Update failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={session.task_title}>
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA3B2]">
        <Badge tone="neutral">{session.kind}</Badge>
        <span>{session.minutes_planned} min planned</span>
        {session.skill_name && <span>· {session.skill_name}</span>}
        <span>· {session.derived_state}</span>
      </div>
      {session.reason && <p className="mt-2 text-[13px] text-[#B9B0FF]">{session.reason}</p>}

      <div className="mt-4 flex flex-col gap-2">
        <Button size="sm" variant="secondary" loading={explain.isPending} onClick={() => explain.mutate()}>
          <Sparkles aria-hidden /> Why this task?
        </Button>
        {explain.data && (
          <div className="rounded-xl border border-[rgba(66,217,255,0.2)] bg-[rgba(66,217,255,0.05)] p-3.5" aria-live="polite">
            <p className="text-[13px] font-semibold text-white">{explain.data.title}</p>
            <p className="mt-1 text-[13px] leading-5 text-[#9AA3B2]">{explain.data.body}</p>
          </div>
        )}
      </div>

      <div className="mt-4">
        <p className="mb-1.5 text-[12.5px] font-medium text-[#9AA3B2]">Resources · linked to this task&apos;s skills</p>
        {detailQuery.isLoading && <p className="text-[13px] text-[#79839A]">Loading resources…</p>}
        {resources.length === 0 && !detailQuery.isLoading && (
          <p className="text-[13px] text-[#79839A]">No linked resources yet.</p>
        )}
        {resources.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {resources.map((r, i) => (
              <li key={r.url ?? `${r.title}-${i}`} className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[13px]">
                {r.url ? (
                  <a href={r.url} target="_blank" rel="noreferrer" className="font-medium text-white hover:underline">{r.title}</a>
                ) : (
                  <span className="font-medium text-white">{r.title}</span>
                )}
                <span className="ml-2 text-xs text-[#79839A]">{r.kind} · {r.minutes} min · {r.skill}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!done && (
        <div className="mt-5 flex flex-col gap-3 border-t border-white/[0.06] pt-4">
          <div className="flex items-center gap-2">
            <Input label="Actual minutes" type="number" min={1} value={actual} onChange={(e) => setActual(e.target.value)} className="w-28" />
            <div className="mt-6 flex gap-2">
              <Button size="sm" loading={act.isPending} onClick={() => act.mutate({ action: 'complete', payload: { minutes_actual: Number(actual) || null } })}>
                <Play aria-hidden /> Complete
              </Button>
              {session.derived_state === 'planned' && (
                <Button size="sm" variant="secondary" loading={act.isPending} onClick={() => act.mutate({ action: 'start', payload: {} })}>Start</Button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Input label="Skip reason (optional)" placeholder="Why skip?" value={skipReason} onChange={(e) => setSkipReason(e.target.value)} className="flex-1" />
            <Button size="sm" variant="ghost" loading={act.isPending} onClick={() => act.mutate({ action: 'skip', payload: { reason: skipReason || null } })} className="mt-6">Skip</Button>
          </div>
          <div className="flex items-center gap-2">
            <Input label="Move to date" type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} className="flex-1" />
            <Button
              size="sm"
              variant="secondary"
              loading={act.isPending}
              disabled={!rescheduleDate}
              onClick={() => act.mutate({ action: 'reschedule', payload: { to_date: rescheduleDate } })}
              className="mt-6"
            >
              <History aria-hidden /> Move
            </Button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}

function WeekStrip({ plan }: { plan: StudyPlan }) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>This week</CardTitle>
          <CardDescription>{plan.total_minutes} min planned</CardDescription>
        </div>
        <CalendarDays className="size-4 text-[#9AA3B2]" aria-hidden />
      </CardHeader>
      <div className="flex items-end justify-between gap-1.5" role="img" aria-label="Daily scheduled minutes for the week">
        {plan.days.map((d) => {
          const h = d.budget_minutes === 0 ? 6 : Math.max(12, Math.round((d.used_minutes / Math.max(d.budget_minutes, 1)) * 100));
          const done = d.sessions.length > 0 && d.sessions.every((s) => ['done', 'skipped'].includes(s.derived_state));
          return (
            <div key={d.day} className="flex flex-1 flex-col items-center gap-1" title={`${d.day}: ${d.used_minutes}/${d.budget_minutes} min`}>
              <div className="flex h-16 w-full items-end rounded-md bg-white/[0.04] p-1">
                <div className={cn('w-full rounded', done ? 'bg-[#35D07F]' : d.used_minutes > 0 ? 'bg-gradient-to-t from-[#6D5DFB] to-[#42D9FF]' : 'bg-white/[0.06]')} style={{ height: `${h}%` }} />
              </div>
              <span className="text-[10px] text-[#79839A]">{['S', 'M', 'T', 'W', 'T', 'F', 'S'][new Date(`${d.day}T12:00:00`).getDay()]}</span>
            </div>
          );
        })}
      </div>
      {plan.deferred.length > 0 && (
        <p className="mt-3 border-t border-white/[0.06] pt-3 text-xs leading-5 text-[#79839A]">
          {plan.deferred.length} task(s) deferred — beyond this week&apos;s capacity, first in next week&apos;s queue.
        </p>
      )}
      {plan.missed_count > 0 && (
        <p className="mt-1.5 text-xs leading-5 text-[#FFC878]">{plan.missed_count} missed earlier — replan to pull them forward in order.</p>
      )}
    </Card>
  );
}

function ConsistencyCard({ consistency }: { consistency: Consistency | null }) {
  if (!consistency) return null;
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Consistency</CardTitle>
          <CardDescription>Finished work, not planned hours</CardDescription>
        </div>
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-white">
          <Flame className="size-4 text-[#FFB84D]" aria-hidden /> {consistency.streak_days}
        </span>
      </CardHeader>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          [String(consistency.sessions_completed_14d), 'sessions'],
          [`${Math.round(consistency.minutes_14d / 60 * 10) / 10}h`, 'focused'],
          [`${Math.round(consistency.completion_rate_14d * 100)}%`, 'finished'],
        ].map(([v, l]) => (
          <div key={l} className="rounded-xl border border-white/[0.07] bg-white/[0.02] py-2.5">
            <p className="text-[15px] font-semibold text-white">{v}</p>
            <p className="text-[11px] text-[#79839A]">{l}</p>
          </div>
        ))}
      </div>
      <p className="mt-2.5 text-xs leading-5 text-[#9AA3B2]">{consistency.explanation}</p>
    </Card>
  );
}

function AssistCard() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const [explainOpen, setExplainOpen] = useState(false);
  const [shortenMin, setShortenMin] = useState('45');

  const explain = useMutation({
    mutationFn: () => api.post<AssistResult>('/api/v1/study/assist', { action: 'explain_plan' }, token),
  });
  const shorten = useMutation({
    mutationFn: (apply: boolean) =>
      api.post<AssistResult>('/api/v1/study/assist', { action: 'shorten_plan', minutes: Number(shortenMin) || 30, apply }, token),
    onSuccess: (res) => {
      if (res.applied) {
        void queryClient.invalidateQueries({ queryKey: PLAN_KEY });
        notify({ title: res.title, description: 'Moved sessions keep their links.', tone: 'success' });
      }
    },
    onError: (e) => notify({ title: 'Assist failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });

  return (
    <Card className="border-[rgba(66,217,255,0.18)] bg-gradient-to-b from-[rgba(66,217,255,0.06)] to-transparent">
      <CardHeader>
        <div>
          <CardTitle>Study assistant</CardTitle>
          <CardDescription>Contextual help, grounded in your plan</CardDescription>
        </div>
        <Sparkles className="size-4 text-[#42D9FF]" aria-hidden />
      </CardHeader>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" loading={explain.isPending} onClick={() => { setExplainOpen(true); explain.mutate(); }}>
          Why today looks like this
        </Button>
      </div>
      <Modal open={explainOpen} onOpenChange={setExplainOpen} title={explain.data?.title ?? 'Today, explained'}>
        {explain.isPending && <p className="text-sm text-[#9AA3B2]">Reading your plan…</p>}
        {explain.data && (
          <div>
            <p className="text-sm leading-6 text-[#9AA3B2]">{explain.data.body}</p>
            <ul className="mt-3 flex flex-col gap-1.5">
              {explain.data.bullets.map((b, i) => <li key={i} className="text-[13px] text-white">· {b}</li>)}
            </ul>
          </div>
        )}
      </Modal>
      <div className="mt-4 flex items-end gap-2 border-t border-white/[0.06] pt-4">
        <Input label="Short day? Minutes available" type="number" min={5} value={shortenMin} onChange={(e) => setShortenMin(e.target.value)} className="w-32" />
        <Button size="sm" variant="secondary" loading={shorten.isPending} onClick={() => shorten.mutate(false)}>
          <Wand2 aria-hidden /> Preview
        </Button>
      </div>
      {shorten.data && !shorten.data.applied && (
        <div className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5" aria-live="polite">
          <p className="text-[13px] font-semibold text-white">{shorten.data.title}</p>
          <p className="mt-1 text-[13px] leading-5 text-[#9AA3B2]">{shorten.data.body}</p>
          <Button size="sm" loading={shorten.isPending} onClick={() => shorten.mutate(true)} className="mt-3">Apply shortening</Button>
        </div>
      )}
      <PageEnter delay={0.05}>
        <p className="mt-3 text-xs text-[#79839A]">Applied changes reschedule sessions with full history — nothing is silently dropped.</p>
      </PageEnter>
    </Card>
  );
}
