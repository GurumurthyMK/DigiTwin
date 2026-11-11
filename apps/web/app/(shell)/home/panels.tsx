'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarDays, CheckCircle2, Circle, Sparkles } from 'lucide-react';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PageEnter } from '@/components/motion/entrance';
import { Progress } from '@/components/ui/progress';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { RoadmapDetail } from '@/lib/roadmap-types';
import type { StudyPlan } from '@/lib/study-types';
import type { TwinAggregate } from '@/lib/twin-types';

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Today's plan from the live study week — deep-links to the workspace. */
export function HomeToday() {
  const token = useAuth((s) => s.token);
  const plan = useQuery({
    queryKey: ['study-current'],
    queryFn: () => api.get<StudyPlan>('/api/v1/study/plans/current', token),
    retry: 1,
  });
  const today = todayISO();
  const sessions = (plan.data?.days.find((d) => d.day === today)?.sessions ?? [])
    .filter((s) => s.status !== 'rescheduled')
    .slice(0, 4);

  return (
    <Card className="h-full">
      <CardHeader>
        <div>
          <CardTitle>Today&apos;s plan</CardTitle>
          <CardDescription>Live from your study week</CardDescription>
        </div>
        <Link href="/study?view=today" className="inline-flex items-center gap-1 text-[13px] font-medium text-[#B9B0FF] hover:text-white">
          Open <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </CardHeader>
      {plan.isLoading && <p className="text-[13px] text-[#79839A]">Loading today…</p>}
      {plan.isError && (plan.error instanceof ApiError && plan.error.status === 404 ? (
        <p className="text-[13px] text-[#79839A]">
          No plan this week yet.{' '}
          <Link href="/study" className="font-medium text-[#B9B0FF] hover:text-white">Plan your week</Link>
        </p>
      ) : (
        <p className="text-[13px] text-[#79839A]">
          Couldn’t load today’s plan.{' '}
          <button type="button" onClick={() => plan.refetch()} className="font-medium text-[#B9B0FF] hover:text-white">Try again</button>
        </p>
      ))}
      {!plan.isLoading && !plan.isError && sessions.length === 0 && (
        <p className="text-[13px] text-[#79839A]">Nothing scheduled — plan a week to fill this space.</p>
      )}
      <ul className="flex flex-col gap-1">
        {sessions.map((t) => {
          const done = t.derived_state === 'done';
          return (
            <li key={t.id} className="flex items-center gap-3 rounded-xl px-2.5 py-2">
              {done ? (
                <CheckCircle2 className="size-4 shrink-0 text-[#35D07F]" aria-label="Completed" />
              ) : (
                <Circle className="size-4 shrink-0 text-[#79839A]" aria-label={t.derived_state} />
              )}
              <div className="min-w-0 flex-1">
                <p className={`truncate text-[13.5px] font-medium ${done ? 'text-[#79839A] line-through' : 'text-white'}`}>{t.task_title}</p>
                <p className="truncate text-xs text-[#79839A]">{t.minutes_planned} min · {t.derived_state.replace('_', ' ')}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** Twin insight from live pace and capacity — no invented streaks. */
export function HomeInsight() {
  const token = useAuth((s) => s.token);
  const twin = useQuery({
    queryKey: ['twin'],
    queryFn: () => api.get<TwinAggregate>('/api/v1/twin', token),
    retry: 1,
  });
  const pace = twin.data?.twin.pace;
  const weak = twin.data?.twin.development_areas[0];

  return (
    <Card className="h-full border-[rgba(66,217,255,0.18)] bg-gradient-to-b from-[rgba(66,217,255,0.06)] to-transparent">
      <CardHeader>
        <div>
          <CardTitle>Twin insight</CardTitle>
          <CardDescription>Why DigiTwin thinks this</CardDescription>
        </div>
        <Sparkles className="size-4 text-[#42D9FF]" aria-hidden />
      </CardHeader>
      {twin.isLoading && <p className="text-[13px] text-[#79839A]">Reading your Twin…</p>}
      {twin.isError && (
        <p className="text-[13px] text-[#79839A]">
          Couldn’t load this insight.{' '}
          <button type="button" onClick={() => twin.refetch()} className="font-medium text-[#B9B0FF] hover:text-white">Try again</button>
        </p>
      )}
      {twin.data && pace && (
        <>
          <p className="text-sm font-medium text-white">
            {pace.verdict === 'on_track' ? 'Pace looks sustainable' : 'Pace is tight — focus matters most'}
          </p>
          <p className="mt-1.5 line-clamp-3 text-[13px] leading-5 text-[#9AA3B2]">{pace.explanation}</p>
          {weak && <p className="mt-3 text-xs text-[#79839A]">Weakest link: {weak.skill} at {weak.confidence}%</p>}
        </>
      )}
      <Link href="/twin" className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#B9B0FF] hover:text-white">
        Open Digital Twin <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </Card>
  );
}

/** Next milestone from the live roadmap — the honest "upcoming" card. */
export function HomeNextMilestone() {
  const token = useAuth((s) => s.token);
  const roadmap = useQuery({
    queryKey: ['roadmap-current'],
    queryFn: () => api.get<RoadmapDetail>('/api/v1/roadmaps/current', token),
    retry: 1,
  });
  const next = (() => {
    for (const phase of roadmap.data?.phases ?? []) {
      for (const m of phase.milestones) {
        if (m.status !== 'done') return { phase, milestone: m };
      }
    }
    return null;
  })();

  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <div>
          <CardTitle>Next milestone</CardTitle>
          <CardDescription>First unfinished step on your trajectory</CardDescription>
        </div>
        <CalendarDays className="size-4 text-[#9AA3B2]" aria-hidden />
      </CardHeader>
      {roadmap.isLoading && <p className="text-[13px] text-[#79839A]">Finding your next step…</p>}
      {roadmap.isError && (roadmap.error instanceof ApiError && roadmap.error.status === 404 ? (
        <p className="text-[13px] text-[#79839A]">
          No roadmap yet.{' '}
          <Link href="/roadmap" className="font-medium text-[#B9B0FF] hover:text-white">Generate one</Link>
        </p>
      ) : (
        <p className="text-[13px] text-[#79839A]">
          Couldn’t load the roadmap.{' '}
          <button type="button" onClick={() => roadmap.refetch()} className="font-medium text-[#B9B0FF] hover:text-white">Try again</button>
        </p>
      ))}
      {!roadmap.isLoading && !roadmap.isError && !next && (
        <p className="text-[13px] text-[#79839A]">Everything is done — generate a fresh roadmap to keep moving.</p>
      )}
      {next && (
        <>
          <p className="text-sm font-medium text-white">{next.milestone.title}</p>
          <p className="mt-0.5 text-xs text-[#79839A]">{next.phase.title} · {next.milestone.tasks.length} tasks · {next.milestone.estimated_hours}h</p>
          {next.milestone.rationale && (
            <p className="mt-2 line-clamp-3 text-[13px] leading-5 text-[#9AA3B2]">{next.milestone.rationale}</p>
          )}
          <div className="mt-3">
            <Progress value={next.milestone.progress} ariaLabel={`${next.milestone.title} progress`} />
          </div>
        </>
      )}
      <PageEnter delay={0.1}>
        <Link href="/ai" className="mt-auto inline-flex items-center gap-2 pt-5 text-[13px] font-medium text-[#B9B0FF] hover:text-white">
          <Sparkles className="size-3.5" aria-hidden /> Ask DigiTwin anything
        </Link>
      </PageEnter>
    </Card>
  );
}

/** Skill status from live Twin confidences. */
export function HomeSkills() {
  const token = useAuth((s) => s.token);
  const twin = useQuery({
    queryKey: ['twin'],
    queryFn: () => api.get<TwinAggregate>('/api/v1/twin', token),
    retry: 1,
  });
  const skills = (twin.data?.skills ?? []).slice(0, 4);

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Skill status</CardTitle>
          <CardDescription>Live Twin confidences with bands · self-assessed until sessions add evidence</CardDescription>
        </div>
      </CardHeader>
      {twin.isLoading && <p className="text-[13px] text-[#79839A]">Loading skills…</p>}
      {twin.isError && (
        <p className="text-[13px] text-[#79839A]">
          Couldn’t load skills.{' '}
          <button type="button" onClick={() => twin.refetch()} className="font-medium text-[#B9B0FF] hover:text-white">Try again</button>
        </p>
      )}
      <ul className="flex flex-col gap-3.5">
        {skills.map((s) => (
          <li key={s.id}>
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="text-[13px] font-medium text-white">{s.name}</span>
              <span className="text-xs text-[#79839A]">{s.band} · {s.confidence}%</span>
            </div>
            <Progress value={s.confidence} ariaLabel={`${s.name} proficiency`} />
          </li>
        ))}
      </ul>
    </Card>
  );
}
