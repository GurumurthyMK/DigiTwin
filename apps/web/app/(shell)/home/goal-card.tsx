'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Flame } from 'lucide-react';
import { GlassCard } from '@/components/ui/card';
import { Progress, ProgressRing } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useTwin } from '@/components/providers';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { RoadmapDetail } from '@/lib/roadmap-types';
import { roleArticle } from '@/lib/utils';

/** Home goal hero powered by the real Twin and roadmap. */
export function HomeGoalCard() {
  const twinQuery = useTwin();
  const token = useAuth((s) => s.token);
  const roadmapQuery = useQuery({
    queryKey: ['roadmap-current'],
    queryFn: () => api.get<RoadmapDetail>('/api/v1/roadmaps/current', token),
    enabled: !!token,
    retry: (count, err) => (err instanceof ApiError && err.status === 404 ? false : count < 1),
  });

  if (twinQuery.isLoading) {
    return (
      <GlassCard>
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-2 h-7 w-3/4" />
        <Skeleton className="mt-2 h-4 w-1/2" />
        <div className="mt-4 flex items-center gap-4">
          <Skeleton className="size-14 rounded-full" />
          <Skeleton className="h-2 flex-1" />
        </div>
      </GlassCard>
    );
  }

  if (twinQuery.isError) {
    return (
      <GlassCard>
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#7FE3FF]">Current goal</p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight text-white">Twin unavailable</h2>
        <p className="mt-1 text-[13px] text-[#9AA3B2]">
          Could not load your Twin right now.{' '}
          <button type="button" onClick={() => twinQuery.refetch()} className="font-medium text-[#B9B0FF] hover:text-white">Try again</button>
        </p>
      </GlassCard>
    );
  }

  const data = twinQuery.data;
  if (!data?.goal) {
    return (
      <GlassCard>
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#7FE3FF]">Current goal</p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight text-white">Complete setup to set a goal</h2>
        <p className="mt-1 text-[13px] text-[#9AA3B2]">Onboarding takes about two minutes.</p>
        <Link href="/onboarding" className="mt-4 inline-block rounded-xl bg-[#6D5DFB] px-4 py-2 text-[13.5px] font-medium text-white hover:bg-[#7D6FFF]">
          Start setup
        </Link>
      </GlassCard>
    );
  }

  const { goal, twin } = data;
  const pace = twin.pace;
  const roadmap = roadmapQuery.data;
  // The ring reflects real roadmap completion. Until a roadmap exists it stays
  // empty and says so — capacity coverage lives in the bar below.
  const coverage = pace.required_weekly_hours > 0 ? (twin.weekly_capacity_hours / pace.required_weekly_hours) * 100 : 0;
  const ringValue = roadmap ? Math.round(roadmap.progress) : 0;
  const ringLabel = roadmap
    ? `Roadmap progress: ${ringValue}% of estimated work complete`
    : 'No roadmap yet';
  return (
    <GlassCard className="relative overflow-hidden">
      <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-[rgba(109,93,251,0.22)] blur-3xl" aria-hidden />
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#7FE3FF]">Current goal</p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight">
        Become {roleArticle(goal.target_role)} <span className="brand-gradient-text">{goal.target_role}</span>
      </h2>
      <p className="mt-1 text-[13px] text-[#9AA3B2]">
        {goal.timeline_months}-month timeline · {twin.weekly_capacity_hours}h/week capacity · Twin {twin.stage} from your onboarding
      </p>
      <div className="mt-4 flex items-center gap-4">
        <ProgressRing value={ringValue} label={ringLabel} />
        <div className="flex-1">
          <Progress value={Math.min(100, coverage)} ariaLabel="Capacity versus required pace" />
          <p className="mt-2 text-xs text-[#9AA3B2]">
            {twin.weekly_capacity_hours}h/wk available vs ~{pace.required_weekly_hours}h/wk needed —{' '}
            {Math.round(coverage)}% of the required pace
          </p>
          {roadmap ? (
            <p className="mt-0.5 text-[11px] text-[#79839A]">
              {roadmap.done_minutes} of {roadmap.total_minutes} planned minutes complete · {roadmap.done_minutes === 0 ? 'nothing finished yet' : 'live roadmap progress'}
            </p>
          ) : (
            <p className="mt-0.5 text-[11px] text-[#79839A]">No roadmap yet — generate one to track progress here.</p>
          )}
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 text-xs text-[#9AA3B2]">
        <Flame className="size-3.5 text-[#FFB84D]" aria-hidden />
        {twin.strengths.length > 0
          ? `Current strengths (self-assessed): ${twin.strengths.slice(0, 2).join(', ')}`
          : 'Strengths emerge as confidence grows'}
      </div>
    </GlassCard>
  );
}
