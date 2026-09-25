'use client';

import { useQuery } from '@tanstack/react-query';
import { GitBranch } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { RoadmapDetail, RoadmapTimeline } from '@/lib/roadmap-types';
import { cn } from '@/lib/utils';

const STATUS_TONE: Record<string, 'success' | 'brand' | 'warning' | 'neutral'> = {
  done: 'success',
  active: 'brand',
  skipped: 'warning',
  pending: 'neutral',
  locked: 'neutral',
  in_progress: 'brand',
};

/** Timeline tab: phases laid across calendar weeks from estimates + capacity. */
export function TimelineTab() {
  const token = useAuth((s) => s.token);
  const timeline = useQuery({
    queryKey: ['roadmap-timeline'],
    queryFn: () => api.get<RoadmapTimeline>('/api/v1/roadmaps/current/timeline', token),
  });

  if (timeline.isLoading) return <SkeletonCard />;
  if (timeline.isError || !timeline.data) return <ErrorState onRetry={() => timeline.refetch()} />;
  const t = timeline.data;
  const todayIdx = Math.max(0, Math.round((new Date(t.today).getTime() - new Date(t.week_start).getTime()) / 604800000));

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Timeline · {t.total_weeks} weeks</CardTitle>
          <CardDescription>{t.weekly_capacity_hours}h/week capacity{t.capacity_assumed ? ' (assumed — set availability)' : ''}</CardDescription>
        </div>
        <Badge tone="neutral">projection</Badge>
      </CardHeader>
      <div className="overflow-x-auto" role="img" aria-label={`Roadmap timeline across ${t.total_weeks} weeks starting ${t.week_start}. Today is week ${todayIdx + 1}.`}>
        <div className="min-w-[560px]">
          <div className="mb-2 flex" aria-hidden>
            <span className="w-40 shrink-0" />
            {Array.from({ length: t.total_weeks }, (_, i) => (
              <span key={i} className={cn('flex-1 text-center text-[10px] tabular-nums', i === todayIdx ? 'font-bold text-white' : 'text-[#79839A]')}>
                {i === todayIdx ? '● ' : ''}W{i + 1}
              </span>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            {t.phases.map((p) => {
              const start = Math.round((new Date(p.start_week).getTime() - new Date(t.week_start).getTime()) / 604800000);
              return (
                <div key={p.id} className="flex items-center gap-2">
                  <span className="w-40 shrink-0 truncate text-xs text-[#9AA3B2]" title={p.title}>{p.title}</span>
                  <div className="relative flex h-7 flex-1 rounded-lg bg-white/[0.04]">
                    <div
                      className={cn('absolute top-0 h-full rounded-lg', p.status === 'done' ? 'bg-[#35D07F]/70' : 'bg-gradient-to-r from-[#6D5DFB] to-[#42D9FF]')}
                      style={{ left: `${(start / t.total_weeks) * 100}%`, width: `${Math.max(4, (p.weeks / t.total_weeks) * 100)}%`, opacity: p.status === 'done' ? 0.9 : 0.55 + (p.progress / 200) }}
                      title={`${p.title}: weeks ${start + 1}–${start + p.weeks}, ${p.progress}%`}
                    />
                    {todayIdx >= start && todayIdx < start + p.weeks && (
                      <span className="absolute top-0 h-full w-px bg-white/70" style={{ left: `${((todayIdx + 0.5) / t.total_weeks) * 100}%` }} aria-hidden />
                    )}
                  </div>
                  <span className="w-14 shrink-0 text-right text-[11px] tabular-nums text-[#79839A]">{p.weeks}w</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <p className="mt-3 text-xs leading-5 text-[#79839A]">{t.note}</p>
    </Card>
  );
}

/** Dependencies tab: readable edge list instead of a node graph. */
export function DependenciesTab({ roadmap }: { roadmap: RoadmapDetail }) {
  const edges: { from: string; fromStatus: string; to: string; toStatus: string; phase: string }[] = [];
  const byId = new Map<number, { title: string; status: string; phase: string }>();
  for (const phase of roadmap.phases) {
    for (const m of phase.milestones) {
      for (const t of m.tasks) byId.set(t.id, { title: t.title, status: t.status, phase: phase.title });
    }
  }
  for (const phase of roadmap.phases) {
    for (const m of phase.milestones) {
      for (const t of m.tasks) {
        for (const dep of t.depends_on) {
          const from = byId.get(dep);
          if (from) edges.push({ from: from.title, fromStatus: from.status, to: t.title, toStatus: t.status, phase: phase.title });
        }
      }
    }
  }
  const blocked = edges.filter((e) => e.fromStatus !== 'done' && e.toStatus !== 'done');

  if (edges.length === 0) {
    return <EmptyState title="No dependencies" description="Tasks in this roadmap stand alone — nothing waits on anything else." />;
  }
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Dependencies · {edges.length}</CardTitle>
          <CardDescription>{blocked.length} still gating unfinished work</CardDescription>
        </div>
        <GitBranch className="size-4 text-[#9AA3B2]" aria-hidden />
      </CardHeader>
      <ol className="flex max-h-[480px] flex-col gap-1.5 overflow-y-auto">
        {edges.map((e, i) => (
          <li key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[13px]">
            <Badge tone={STATUS_TONE[e.fromStatus] ?? 'neutral'}>{e.fromStatus}</Badge>
            <span className="min-w-0 flex-1 truncate text-[#9AA3B2]">{e.from}</span>
            <span className="shrink-0 text-[#79839A]" aria-hidden>→</span>
            <Badge tone={STATUS_TONE[e.toStatus] ?? 'neutral'}>{e.toStatus}</Badge>
            <span className="min-w-0 flex-1 truncate text-white">{e.to}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
