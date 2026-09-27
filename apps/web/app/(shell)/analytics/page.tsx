'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Flame } from 'lucide-react';
import { SectionHeader } from '@/components/shell/section-header';
import { PageEnter, Stagger, StaggerItem } from '@/components/motion/entrance';
import { AreaChart, BarRow, Sparkline } from '@/components/charts/charts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { ActivityItem, AnalyticsOverview } from '@/lib/analytics-types';

const KIND_LABELS: Record<string, string> = {
  session_completed: 'Finished session',
  session_skipped: 'Skipped',
  session_rescheduled: 'Rescheduled',
  session_started: 'Started',
  plan_generated: 'Week planned',
  plan_shortened: 'Day shortened',
};

export default function AnalyticsPage() {
  const token = useAuth((s) => s.token);
  const router = useRouter();
  const overview = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: () => api.get<AnalyticsOverview>('/api/v1/analytics/overview', token),
  });

  if (overview.isLoading) {
    return (
      <div>
        <SectionHeader eyebrow="Command center" title="Analytics" />
        <div className="grid gap-4"><SkeletonCard /><SkeletonCard /></div>
      </div>
    );
  }
  if (overview.isError || !overview.data) {
    return (
      <div>
        <SectionHeader eyebrow="Command center" title="Analytics" />
        <ErrorState onRetry={() => overview.refetch()} />
      </div>
    );
  }
  const data = overview.data;
  const activeDays = data.study_days.filter((d) => d.minutes > 0).length;
  const bestDay = data.study_days.reduce((a, b) => (b.minutes > a.minutes ? b : a), data.study_days[0]);

  return (
    <div>
      <SectionHeader
        eyebrow="Command center"
        title="Analytics"
        description="Derived from your append-only history — finished minutes, observed evidence, frozen snapshots. Nothing sampled, nothing smoothed."
      />
      <Stagger>
        <StaggerItem>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="30-day focus" value={`${Math.round(data.minutes_30d / 60 * 10) / 10}h`} hint={`${activeDays} active days`} />
            <Metric label="Sessions finished" value={String(data.totals.sessions_completed)} hint="all time" />
            <Metric
              label="Day streak"
              value={String(data.consistency.streak_days)}
              hint="consecutive days with finished work"
              icon={<Flame className="size-4 text-[#FFB84D]" aria-hidden />}
            />
            <Metric label="Finish rate" value={`${Math.round(data.consistency.completion_rate_14d * 100)}%`} hint="started work finished, 14d" />
          </div>
        </StaggerItem>

        <div className="mt-4 grid gap-4 xl:grid-cols-5">
          <StaggerItem className="xl:col-span-3">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Study activity · 30 days</CardTitle>
                  <CardDescription>Finished session minutes per day</CardDescription>
                </div>
                <Badge tone="neutral">UTC days</Badge>
              </CardHeader>
              <AreaChart
                data={data.study_days.map((d) => ({ x: d.date.slice(5), y: d.minutes }))}
                label="Study minutes per day, last 30 days"
                summary={`${data.minutes_30d} minutes across ${activeDays} active days. Best day ${bestDay.date} with ${bestDay.minutes} minutes.`}
                formatX={(x, i) => (i % 5 === 0 ? x : '')}
              />
            </Card>
          </StaggerItem>
          <StaggerItem className="xl:col-span-2">
            <Card className="h-full">
              <CardHeader>
                <div>
                  <CardTitle>Roadmap progress</CardTitle>
                  <CardDescription>Cumulative finished minutes vs roadmap total</CardDescription>
                </div>
              </CardHeader>
              {data.roadmap ? (
                <div className="flex flex-col gap-3.5">
                  <div>
                    <div className="mb-1.5 flex items-baseline justify-between">
                      <span className="text-[13px] font-medium text-white">Overall</span>
                      <span className="text-xs tabular-nums text-[#9AA3B2]">{data.roadmap.progress}% · {data.roadmap.done_minutes}/{data.roadmap.total_minutes} min</span>
                    </div>
                    <Progress value={data.roadmap.progress} ariaLabel="Overall roadmap progress" />
                  </div>
                  {data.roadmap.phases.map((p) => (
                    <BarRow key={p.title} label={p.title} value={p.progress} max={100} display={`${Math.round(p.progress)}%`} />
                  ))}
                  <Link href="/roadmap" className="mt-1 inline-flex items-center gap-1 text-[13px] font-medium text-[#B9B0FF] hover:text-white">
                    Open roadmap <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </div>
              ) : (
                <EmptyState
                  title="No roadmap yet"
                  description="Generate a roadmap to track trajectory progress here."
                  actionLabel="Open roadmap"
                  onAction={() => router.push('/roadmap')}
                />
              )}
            </Card>
          </StaggerItem>
        </div>

        <StaggerItem>
          <Card className="mt-4">
            <CardHeader>
              <div>
                <CardTitle>Skill development</CardTitle>
                <CardDescription>Onboarding baseline → observed completions. Deltas come from finished sessions, each capped at +2.</CardDescription>
              </div>
              <Link href="/twin" className="inline-flex items-center gap-1 text-[13px] font-medium text-[#B9B0FF] hover:text-white">
                Twin evidence <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </CardHeader>
            {data.skill_series.length === 0 ? (
              <EmptyState title="No skill signals yet" description="Complete onboarding to set baselines." />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {data.skill_series.map((s) => (
                  <li key={s.name} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13.5px] font-medium text-white">{s.name}</p>
                      <Badge tone={s.delta > 0 ? 'success' : 'neutral'}>{s.delta > 0 ? `+${s.delta}` : s.delta}</Badge>
                    </div>
                    <div className="mt-2 flex items-end justify-between gap-2">
                      <Sparkline values={s.points.map((p) => p.confidence)} label={`${s.name} confidence trend`} />
                      <p className="text-xs tabular-nums text-[#79839A]">{s.baseline ?? '—'} → {s.current}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </StaggerItem>

        <StaggerItem>
          <ActivityFeed />
        </StaggerItem>
        <StaggerItem>
          <GoalMilestones />
        </StaggerItem>
      </Stagger>
      <PageEnter delay={0.05}>
        <p className="mt-6 text-xs leading-5 text-[#79839A]">
          Progress curves use actual finished minutes against estimate totals, so they can trail the roadmap&apos;s estimate-based percentage — that gap is honest, not a bug.
        </p>
      </PageEnter>
    </div>
  );
}

function Metric({ label, value, hint, icon }: { label: string; value: string; hint: string; icon?: React.ReactNode }) {
  return (
    <Card className="!p-4">
      <p className="flex items-center gap-1.5 text-xs text-[#79839A]">{icon}{label}</p>
      <p className="mt-1 text-[26px] font-bold tabular-nums tracking-tight text-white">{value}</p>
      <p className="mt-0.5 text-xs text-[#79839A]">{hint}</p>
    </Card>
  );
}

interface GoalMilestone {
  id: number;
  title: string;
  order: number;
  status: string;
  progress: number;
}

/** Goal milestones mirrored from roadmap phases — goal and trajectory agree. */
function GoalMilestones() {
  const token = useAuth((s) => s.token);
  const milestones = useQuery({
    queryKey: ['goal-milestones'],
    queryFn: () => api.get<GoalMilestone[]>('/api/v1/goals/current/milestones', token),
    retry: 1,
  });
  if (milestones.isLoading) {
    return (
      <Card className="mt-4">
        <p className="text-[13px] text-[#79839A]">Loading milestones…</p>
      </Card>
    );
  }
  if (milestones.isError || !milestones.data || milestones.data.length === 0) {
    if (milestones.isError) {
      return (
        <Card className="mt-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13px] text-[#79839A]">Couldn’t load goal milestones.</p>
            <Button size="sm" variant="secondary" onClick={() => milestones.refetch()}>Try again</Button>
          </div>
        </Card>
      );
    }
    return null;
  }
  return (
    <Card className="mt-4">
      <CardHeader>
        <div>
          <CardTitle>Goal milestones</CardTitle>
          <CardDescription>Mirrored from roadmap phases — they cannot disagree</CardDescription>
        </div>
      </CardHeader>
      <ol className="flex flex-col gap-2.5">
        {milestones.data.map((m) => (
          <li key={m.id}>
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-medium text-white">{m.order}. {m.title}</span>
              <span className="shrink-0 text-xs tabular-nums text-[#79839A]">{Math.round(m.progress)}% · {m.status}</span>
            </div>
            <Progress value={m.progress} ariaLabel={`${m.title} milestone progress`} />
          </li>
        ))}
      </ol>
    </Card>
  );
}

function ActivityFeed() {
  const token = useAuth((s) => s.token);
  const [kind, setKind] = useState<string | undefined>(undefined);
  const [offset, setOffset] = useState(0);
  const feed = useQuery({
    queryKey: ['analytics-activity', kind, offset],
    queryFn: () => {
      const params = new URLSearchParams({ limit: '10', offset: String(offset) });
      if (kind) params.set('kind', kind);
      return api.get<{ items: ActivityItem[]; total: number }>(`/api/v1/analytics/activity?${params}`, token);
    },
  });

  return (
    <Card className="mt-4">
      <CardHeader>
        <div>
          <CardTitle>Activity history</CardTitle>
          <CardDescription>Everything the Twin learns from, newest first</CardDescription>
        </div>
        <select
          aria-label="Filter by activity kind"
          value={kind ?? ''}
          onChange={(e) => {
            setKind(e.target.value || undefined);
            setOffset(0);
          }}
          className="h-9 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-[13px] text-white focus:outline-none"
        >
          <option value="">All activity</option>
          {Object.entries(KIND_LABELS).map(([k, l]) => (
            <option key={k} value={k} className="bg-[#171B24]">{l}</option>
          ))}
        </select>
      </CardHeader>
      {feed.isLoading && <p className="text-[13px] text-[#79839A]">Loading…</p>}
      {feed.isError && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] text-[#79839A]">Couldn’t load activity.</p>
          <Button size="sm" variant="secondary" onClick={() => feed.refetch()}>Try again</Button>
        </div>
      )}
      {feed.data && feed.data.items.length === 0 && <p className="text-[13px] text-[#79839A]">No activity yet — finish a study session to start the trail.</p>}
      {feed.data && (
        <>
          <ol className="relative flex flex-col gap-0 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-white/10">
            {feed.data.items.map((a) => (
              <li key={a.id} className="relative flex gap-3 py-2 pl-5">
                <span className="absolute left-0 top-3 size-[11px] rounded-full border-2 border-[#6D5DFB] bg-[#0B0D12]" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-white">
                    {KIND_LABELS[a.kind] ?? a.kind}
                    {a.minutes != null && <span className="text-[#79839A]"> · {a.minutes} min</span>}
                  </p>
                  <p className="text-xs text-[#79839A]">{a.created_at ? new Date(a.created_at).toLocaleString() : '—'}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-3 flex items-center gap-3">
            <Button size="sm" variant="secondary" disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - 10))}>Newer</Button>
            <Button size="sm" variant="secondary" disabled={offset + 10 >= (feed.data?.total ?? 0)} onClick={() => setOffset((o) => o + 10)}>Older</Button>
            <span className="text-xs text-[#79839A]">{feed.data.total} total</span>
          </div>
        </>
      )}
    </Card>
  );
}
