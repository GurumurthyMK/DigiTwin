'use client';

import { Fragment } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SkeletonCard } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/states';
import { useToast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { StudyPlan } from '@/lib/study-types';

export interface PlanSummary {
  id: number;
  week_start: string;
  status: string;
  total_minutes: number;
  sessions: number;
  sessions_done: number;
  is_current_week: boolean;
}

/** Plans tab: week history with per-week completion, plus regeneration. */
export function PlansTab({ onRegenerated }: { onRegenerated: () => void }) {
  const token = useAuth((s) => s.token);
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const history = useQuery({
    queryKey: ['study-plans-history'],
    queryFn: () => api.get<PlanSummary[]>('/api/v1/study/plans/history', token),
  });
  const regenerate = useMutation({
    mutationFn: () => api.post<StudyPlan>('/api/v1/study/plans/generate', {}, token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['study-current'] });
      void queryClient.invalidateQueries({ queryKey: ['study-plans-history'] });
      notify({ title: 'Week replanned', description: 'Carry-over pulled forward in dependency order.', tone: 'success' });
      onRegenerated();
    },
    onError: (e) => notify({ title: 'Replan failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });

  if (history.isLoading) return <SkeletonCard />;
  if (history.isError || !history.data) return <ErrorState onRetry={() => history.refetch()} />;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-[#9AA3B2]">
          Regenerating supersedes the current week — sessions already finished stay finished, the rest is replanned.
        </p>
        <Button variant="secondary" size="sm" loading={regenerate.isPending} onClick={() => regenerate.mutate()}>
          <RotateCcw aria-hidden /> Replan week
        </Button>
      </div>
      {history.data.map((p) => (
        <Card key={p.id} className="!p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13.5px] font-medium text-white">Week of {p.week_start}</span>
            {p.is_current_week && <Badge tone="brand">current</Badge>}
            {p.status === 'superseded' && <Badge tone="neutral">superseded</Badge>}
            <span className="ml-auto text-xs tabular-nums text-[#9AA3B2]">
              {p.sessions_done}/{p.sessions} sessions · {p.total_minutes} min
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]" role="img" aria-label={`Week of ${p.week_start}: ${p.sessions_done} of ${p.sessions} sessions done`}>
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#6D5DFB] to-[#42D9FF]"
              style={{ width: `${p.sessions > 0 ? Math.round((p.sessions_done / p.sessions) * 100) : 0}%` }}
            />
          </div>
        </Card>
      ))}
    </div>
  );
}

export function WeekGrid({ plan, renderRow }: { plan: StudyPlan; renderRow: (s: StudyPlan['days'][number]['sessions'][number]) => React.ReactNode }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {plan.days.map((d) => (
        <Card key={d.day} className="!p-4">
          <CardHeader>
            <div>
              <CardTitle className="text-[14px]">
                {new Date(`${d.day}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
              </CardTitle>
              <CardDescription>{d.used_minutes}/{d.budget_minutes} min · {d.kind}</CardDescription>
            </div>
          </CardHeader>
          {d.sessions.length === 0 ? (
            <p className="text-[13px] text-[#79839A]">{d.explanation}</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {d.sessions.filter((s) => s.status !== 'rescheduled').map((s) => (
                <Fragment key={s.id}>{renderRow(s)}</Fragment>
              ))}
            </ul>
          )}
        </Card>
      ))}
      {plan.deferred.length > 0 && (
        <Card className="!p-4 md:col-span-2">
          <CardTitle className="text-[14px]">Deferred to next week · {plan.deferred.length}</CardTitle>
          <ul className="mt-2 flex flex-col gap-1">
            {plan.deferred.map((t) => (
              <li key={t.task_id} className="text-[13px] text-[#9AA3B2]">
                {t.title} <span className="text-[#79839A]">· {t.minutes} min — {t.reason}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
