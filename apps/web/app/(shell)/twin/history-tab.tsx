'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SkeletonCard } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/states';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { cn } from '@/lib/utils';

interface TwinSignal {
  id: number;
  kind: string;
  label: string;
  detail: Record<string, unknown>;
  weight: number;
  created_at: string | null;
}

interface SnapshotSummary {
  id: number;
  reason: string;
  created_at: string;
}

interface SnapshotDetail extends SnapshotSummary {
  derived: Record<string, unknown>;
}

const KIND_TONE: Record<string, 'brand' | 'accent' | 'success' | 'neutral'> = {
  onboarding_completed: 'brand',
  roadmap_generated: 'accent',
  roadmap_adapted: 'accent',
  study_completion: 'success',
  skill_self_assessment: 'neutral',
};

function prettyReason(reason: string): string {
  return reason.split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
}

/** History tab: frozen snapshots plus the append-only evidence feed. */
export function HistoryTab() {
  const token = useAuth((s) => s.token);
  const [openId, setOpenId] = useState<number | null>(null);
  const snapshots = useQuery({
    queryKey: ['twin-snapshots-full'],
    queryFn: () => api.get<SnapshotSummary[]>('/api/v1/twin/snapshots', token),
  });
  const signals = useQuery({
    queryKey: ['twin-signals'],
    queryFn: () => api.get<TwinSignal[]>('/api/v1/twin/signals?limit=30', token),
  });
  const detail = useQuery({
    queryKey: ['twin-snapshot', openId],
    queryFn: () => api.get<SnapshotDetail>(`/api/v1/twin/snapshots/${openId}`, token),
    enabled: openId !== null,
  });

  if (snapshots.isLoading || signals.isLoading) return <SkeletonCard />;
  if (snapshots.isError || signals.isError || !snapshots.data || !signals.data) {
    return <ErrorState onRetry={() => { void snapshots.refetch(); void signals.refetch(); }} />;
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>State changes</CardTitle>
            <CardDescription>Frozen snapshots — the Twin never rewrites history</CardDescription>
          </div>
          <Badge tone="neutral">{snapshots.data.length}</Badge>
        </CardHeader>
        <ol className="relative flex flex-col gap-0 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-white/10">
          {snapshots.data.map((s) => {
            const open = openId === s.id;
            return (
              <li key={s.id} className="relative py-2 pl-5">
                <span className="absolute left-0 top-3.5 size-[11px] rounded-full border-2 border-[#6D5DFB] bg-[#0B0D12]" aria-hidden />
                <button type="button" onClick={() => setOpenId(open ? null : s.id)} aria-expanded={open} className="flex w-full items-center gap-2 text-left">
                  <span className="flex-1 text-[13.5px] font-medium text-white">#{s.id} · {prettyReason(s.reason)}</span>
                  <ChevronDown className={cn('size-4 text-[#79839A] transition-transform', open && 'rotate-180')} aria-hidden />
                </button>
                <p className="text-xs text-[#79839A]">{new Date(s.created_at).toLocaleString()}</p>
                {open && (
                  <div className="mt-2 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5" aria-live="polite">
                    {detail.isLoading && <p className="text-[13px] text-[#79839A]">Loading snapshot…</p>}
                    {detail.data && <DerivedSummary derived={detail.data.derived} />}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </Card>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Evidence feed</CardTitle>
            <CardDescription>Newest signals first — why the Twin believes what it believes</CardDescription>
          </div>
        </CardHeader>
        <ul className="flex flex-col gap-2">
          {signals.data.map((s) => (
            <li key={s.id} className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <Badge tone={KIND_TONE[s.kind] ?? 'neutral'}>{s.kind.replaceAll('_', ' ')}</Badge>
                <span className="ml-auto text-[11px] text-[#79839A]">weight {s.weight}</span>
              </div>
              <p className="mt-1.5 text-[13px] text-white">{s.label}</p>
              <p className="text-xs text-[#79839A]">{s.created_at ? new Date(s.created_at).toLocaleString() : '—'}</p>
            </li>
          ))}
          {signals.data.length === 0 && <li className="text-[13px] text-[#79839A]">No signals yet.</li>}
        </ul>
      </Card>
    </div>
  );
}

function DerivedSummary({ derived }: { derived: Record<string, unknown> }) {
  const entries: [string, string][] = [
    ['Stage', String(derived.stage ?? '—')],
    ['Weekly capacity', `${String(derived.weekly_capacity_hours ?? '—')}h`],
    ['Builder', String(derived.builder ?? '—')],
  ];
  const pace = derived.pace as { verdict?: string } | undefined;
  if (pace?.verdict) entries.push(['Pace', pace.verdict.replace('_', ' ')]);
  const strengths = derived.strengths as string[] | undefined;
  if (strengths?.length) entries.push(['Strengths', strengths.join(', ')]);
  const extras = Object.keys(derived).filter((k) => !['stage', 'weekly_capacity_hours', 'builder', 'pace', 'strengths', 'skills', 'development_areas', 'goal', 'stage_explanation', 'capacity_explanation', 'interests_note'].includes(k));
  for (const k of extras) entries.push([k, JSON.stringify(derived[k])]);
  return (
    <dl className="grid gap-2 sm:grid-cols-2">
      {entries.map(([k, v]) => (
        <div key={k}>
          <dt className="text-[11px] uppercase tracking-[0.06em] text-[#79839A]">{k}</dt>
          <dd className="mt-0.5 text-[13px] text-white">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
