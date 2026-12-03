'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowRight, X } from 'lucide-react';
import { SkillRadar } from '@/components/charts/radar';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SkeletonCard } from '@/components/ui/skeleton';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { TwinAggregate } from '@/lib/twin-types';

interface SkillTarget {
  id: number;
  name: string;
  confidence: number;
  required_level: number | null;
}

export interface AIInsight {
  id: number;
  kind: string;
  title: string;
  body: string | null;
  evidence: Record<string, unknown>;
  dismissed: boolean;
  created_at: string;
}

/** Twin portrait: current shape vs roadmap targets — the recognizable visual. */
export function TwinPortrait({ twin }: { twin: TwinAggregate }) {
  const token = useAuth((s) => s.token);
  const targets = useQuery({
    queryKey: ['skills-targets'],
    queryFn: () => api.get<SkillTarget[]>('/api/v1/skills', token),
  });
  const byName = new Map((targets.data ?? []).map((s) => [s.name.toLowerCase(), s.required_level]));

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Skill portrait</CardTitle>
          <CardDescription>Now vs roadmap target — the gap is the work</CardDescription>
        </div>
        <Badge tone="brand">{twin.twin.stage}</Badge>
      </CardHeader>
      {targets.isLoading && <p className="text-[13px] text-[#79839A]">Drawing portrait…</p>}
      {targets.isError && (
        <p className="text-[13px] text-[#79839A]">
          Couldn’t load roadmap targets.{' '}
          <button type="button" onClick={() => targets.refetch()} className="font-medium text-[#B9B0FF] hover:text-white">Try again</button>
        </p>
      )}
      {targets.data && (
        <div className="mx-auto w-full max-w-[360px]">
          <SkillRadar
            size={320}
            skills={twin.skills.map((s) => ({
              name: s.name,
              confidence: s.confidence,
              target: byName.get(s.name.toLowerCase()) ?? null,
            }))}
          />
        </div>
      )}
      <p className="mt-2 text-xs leading-5 text-[#79839A]">
        Confidence is self-assessed plus observed nudges — heuristic, not measured. Targets come from your roadmap template.
      </p>
    </Card>
  );
}

/** Latest undismissed insights with evidence and dismiss. */
export function InsightFeed() {
  const token = useAuth((s) => s.token);
  const queryClient = useQueryClient();
  const insights = useQuery({
    queryKey: ['ai-insights'],
    queryFn: () => api.get<AIInsight[]>('/api/v1/ai/insights', token),
  });
  const dismiss = useMutation({
    mutationFn: (id: number) => api.post(`/api/v1/ai/insights/${id}/dismiss`, {}, token),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['ai-insights'] }),
  });

  if (insights.isLoading) return <SkeletonCard />;
  if (insights.isError) {
    const err = insights.error;
    if (err instanceof ApiError && err.status === 404) return null;
    return null;
  }
  const items = (insights.data ?? []).slice(0, 3);
  if (items.length === 0) return null;
  const single = items.length === 1;

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Latest signals</CardTitle>
          <CardDescription>What changed and why it matters</CardDescription>
        </div>
        <Link href="/analytics" className="inline-flex items-center gap-1 text-[13px] font-medium text-[#B9B0FF] hover:text-white">
          History <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </CardHeader>
      <ul className={single ? 'flex flex-col gap-2.5' : 'grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3'}>
        {items.map((i) => (
          <li
            key={i.id}
            className={single
              ? 'w-full max-w-3xl rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 sm:p-5'
              : 'rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5'}
          >
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-medium text-white">{i.title}</p>
                {i.body && <p className="mt-1 text-[13px] leading-5 text-[#9AA3B2]">{i.body}</p>}
                {typeof i.evidence?.narrative === 'string' && (
                  <p className="mt-1.5 border-l-2 border-[rgba(66,217,255,0.4)] pl-2.5 text-[13px] italic leading-5 text-[#9AA3B2]">
                    {i.evidence.narrative}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss.mutate(i.id)}
                aria-label={`Dismiss: ${i.title}`}
                className="rounded-md p-1 text-[#79839A] hover:text-white"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
