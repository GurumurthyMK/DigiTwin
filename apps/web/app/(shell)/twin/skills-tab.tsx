'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Sparkline } from '@/components/charts/charts';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { SkillTrail } from '@/lib/analytics-types';
import type { TwinAggregate } from '@/lib/twin-types';

/** Skills tab: every tracked skill with its observed trail, band and evidence. */
export function SkillsTab({ twin }: { twin: TwinAggregate }) {
  const token = useAuth((s) => s.token);
  const trails = useQuery({
    queryKey: ['analytics-overview-skills'],
    queryFn: () => api.get<{ skill_series: SkillTrail[] }>('/api/v1/analytics/overview', token),
    select: (d) => d.skill_series,
  });
  const byName = new Map((trails.data ?? []).map((s) => [s.name.toLowerCase(), s]));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Proficiency vs targets</CardTitle>
            <CardDescription>Self-assessed now, roadmap targets where generation assigned them</CardDescription>
          </div>
          <Link href="/analytics" className="inline-flex items-center gap-1 text-[13px] font-medium text-[#B9B0FF] hover:text-white">
            Analytics <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </CardHeader>
        {trails.isLoading && <p className="text-[13px] text-[#79839A]">Loading trails…</p>}
        {trails.isError && <ErrorState onRetry={() => trails.refetch()} />}
        {trails.data && (
          <ul className="flex flex-col gap-4">
            {twin.skills.map((s) => {
              const trail = byName.get(s.name.toLowerCase());
              return (
                <li key={s.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-medium text-white">{s.name}</span>
                    <span className="flex items-center gap-2">
                      {trail && trail.points.length > 1 && (
                        <Sparkline values={trail.points.map((p) => p.confidence)} label={`${s.name} trend`} />
                      )}
                      <Badge tone={s.band === 'strong' ? 'success' : s.band === 'developing' ? 'brand' : 'warning'}>{s.band}</Badge>
                    </span>
                  </div>
                  <Progress value={s.confidence} ariaLabel={`${s.name} confidence`} />
                  <p className="mt-1 text-xs text-[#79839A]">
                    {s.confidence}% now
                    {trail && trail.baseline != null && trail.delta !== 0 && (
                      <> · {trail.delta > 0 ? '+' : ''}{trail.delta} since onboarding (observed)</>
                    )}
                    {trail && trail.delta === 0 && <> · unchanged since onboarding</>}
                  </p>
                  <details className="mt-1.5">
                    <summary className="cursor-pointer text-xs text-[#B9B0FF] hover:text-white">Evidence ({s.evidence.length})</summary>
                    <ul className="mt-1.5 flex flex-col gap-1 border-t border-white/[0.06] pt-1.5">
                      {s.evidence.map((e, i) => (
                        <li key={i} className="text-xs leading-5 text-[#9AA3B2]">· {e}</li>
                      ))}
                    </ul>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Development trends</CardTitle>
              <CardDescription>What observed evidence changed</CardDescription>
            </div>
          </CardHeader>
          {trails.data && trails.data.length === 0 && (
            <EmptyState title="No movement yet" description="Finish study sessions — each one trails a signal here." />
          )}
          {trails.data && (
            <ul className="flex flex-col gap-2">
              {trails.data.filter((s) => s.delta !== 0).map((s) => (
                <li key={s.name} className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-[13px]">
                  <span className="text-white">{s.name}</span>
                  <span className="text-xs tabular-nums text-[#79839A]">{s.baseline} → {s.current} <span className="text-[#5FE3A1]">({s.delta > 0 ? '+' : ''}{s.delta})</span></span>
                </li>
              ))}
              {trails.data.every((s) => s.delta === 0) && (
                <li className="text-[13px] text-[#79839A]">Estimates match onboarding baselines — no observed movement yet.</li>
              )}
            </ul>
          )}
        </Card>
        <Card>
          <CardTitle>Goal alignment</CardTitle>
          <CardDescription>How the Twin reads your trajectory</CardDescription>
          <p className="mt-2 text-[13px] leading-5 text-[#9AA3B2]">
            {twin.goal
              ? `Targeting ${twin.goal.target_role} over ${twin.goal.timeline_months} months at ${twin.twin.weekly_capacity_hours}h/week — pace reads ${twin.twin.pace.verdict === 'on_track' ? 'sustainable' : 'tight'}. Alignment is qualitative until roadmap evidence accumulates; the pace verdict and development areas above are the honest signals.`
              : 'No goal set — alignment needs a target. Run setup to add one.'}
          </p>
        </Card>
      </div>
    </div>
  );
}

export function SkillsTabFallback() {
  return <SkeletonCard />;
}
