'use client';

import { BrainCircuit, History, ShieldCheck } from 'lucide-react';
import { SectionHeader } from '@/components/shell/section-header';
import { Stagger, StaggerItem } from '@/components/motion/entrance';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle, GlassCard } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Tabs } from '@/components/ui/tabs';
import { HistoryTab } from './history-tab';
import { InsightFeed, TwinPortrait } from './portrait';
import { SkillsTab } from './skills-tab';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { useTwin } from '@/components/providers';
import { SnapshotHistory } from './snapshot-history';
import { ApiError } from '@/lib/api';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function TwinPage() {
  const twinQuery = useTwin();
  const router = useRouter();

  if (twinQuery.isLoading) {
    return (
      <div>
        <SectionHeader eyebrow="State layer" title="Digital Twin" />
        <div className="grid gap-4 lg:grid-cols-3">
          <SkeletonCard /><SkeletonCard /><SkeletonCard />
        </div>
      </div>
    );
  }

  if (twinQuery.isError) {
    const err = twinQuery.error;
    if (err instanceof ApiError && err.status === 404) {
      return (
        <div>
          <SectionHeader eyebrow="State layer" title="Digital Twin" description="Your Twin is not set up yet." />
          <EmptyState
            title="No Twin yet"
            description="Complete the guided setup so DigiTwin can assemble your initial state from your reality, goals and time."
            actionLabel="Start onboarding"
            onAction={() => { router.push('/onboarding'); }}
          />
        </div>
      );
    }
    return (
      <div>
        <SectionHeader eyebrow="State layer" title="Digital Twin" />
        <ErrorState description={err.message} onRetry={() => twinQuery.refetch()} />
      </div>
    );
  }

  const data = twinQuery.data;
  if (!data) {
    return (
      <div>
        <SectionHeader eyebrow="State layer" title="Digital Twin" />
        <ErrorState onRetry={() => twinQuery.refetch()} />
      </div>
    );
  }
  const t = data.twin;

  return (
    <div>
      <SectionHeader
        eyebrow={`State layer · ${t.builder}`}
        title="Digital Twin"
        description="Built from your onboarding. Every belief below links to the evidence behind it."
        action={<Badge tone="brand"><ShieldCheck className="size-3" aria-hidden /> Explainable</Badge>}
      />
      <Tabs
        defaultValue="overview"
        items={[
          {
            value: 'overview',
            label: 'Overview',
            content: (
      <Stagger>
        {/* Tier 1 — Twin state: portrait leads, capacity/pace support compactly. */}
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <StaggerItem className="min-w-0 lg:col-span-2">
            <TwinPortrait twin={data} />
          </StaggerItem>
          <div className="flex min-w-0 flex-col gap-4">
            <StaggerItem>
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Capacity</CardTitle>
                    <CardDescription>{t.weekly_capacity_hours}h per week</CardDescription>
                  </div>
                </CardHeader>
                <p className="text-[13px] leading-5 text-[#9AA3B2]">{t.capacity_explanation}</p>
              </Card>
            </StaggerItem>
            <StaggerItem>
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Pace</CardTitle>
                    <CardDescription>{t.pace.verdict === 'on_track' ? 'Sustainable' : 'Tight'}</CardDescription>
                  </div>
                  <Badge tone={t.pace.verdict === 'on_track' ? 'success' : 'warning'}>{t.pace.required_weekly_hours}h/wk needed</Badge>
                </CardHeader>
                <p className="text-[13px] leading-5 text-[#9AA3B2]">{t.pace.explanation}</p>
              </Card>
            </StaggerItem>
          </div>
        </div>

        {/* Twin state detail — dense skills evidence keeps its full-width room. */}
        <StaggerItem className="mt-4 min-w-0">
          <GlassCard>
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#6D5DFB] to-[#42D9FF]">
                <BrainCircuit className="size-5 text-white" aria-hidden />
              </span>
              <div>
                <h2 className="text-[16px] font-semibold text-white">
                  {data.goal ? `Becoming ${data.goal.target_role}` : 'Goal not set'} · {t.weekly_capacity_hours}h/week
                </h2>
                <p className="text-[13px] text-[#9AA3B2]">
                  {data.education ? `${data.education.degree} · ${data.education.department}` : 'Education not set'}
                </p>
              </div>
              <Badge tone="success" className="ml-auto">{t.stage}</Badge>
            </div>
            <p className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 text-[13px] leading-5 text-[#9AA3B2]">
              <span className="font-medium text-white">Why this stage: </span>{t.stage_explanation}
            </p>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {data.skills.map((s) => (
                <details key={s.id} className="group rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                  <summary className="cursor-pointer list-none">
                    <div className="mb-1.5 flex items-baseline justify-between gap-2">
                      <span className="text-[13.5px] font-medium text-white">{s.name}</span>
                      <Badge tone={s.band === 'strong' ? 'success' : s.band === 'developing' ? 'brand' : 'warning'}>{s.band}</Badge>
                    </div>
                    <Progress value={s.confidence} ariaLabel={`${s.name} confidence`} />
                    <p className="mt-1.5 text-xs text-[#79839A] underline-offset-2 group-open:no-underline">Why? <span className="underline">show evidence</span></p>
                  </summary>
                  <ul className="mt-2 flex flex-col gap-1.5 border-t border-white/[0.06] pt-2.5">
                    {s.evidence.map((e, i) => (
                      <li key={i} className="flex gap-2 text-xs leading-5 text-[#9AA3B2]">
                        <History className="mt-1 size-3 shrink-0 text-[#79839A]" aria-hidden />{e}
                      </li>
                    ))}
                    <li className="text-xs text-[#79839A]">Evidence confidence: {s.evidence_confidence}</li>
                  </ul>
                </details>
              ))}
            </div>
          </GlassCard>
        </StaggerItem>

        {/* Tier 2 — Current signals: editorial full-width, compact when sparse. */}
        <StaggerItem className="mt-4 min-w-0">
          <InsightFeed />
        </StaggerItem>

        {/* Tier 3 — Dense lower section: development areas + supporting context. */}
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
          <StaggerItem className="min-w-0">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Development areas</CardTitle>
                  <CardDescription>Lowest-confidence skills first</CardDescription>
                </div>
              </CardHeader>
              <ul className="flex flex-col gap-3">
                {t.development_areas.map((d) => (
                  <li key={d.skill} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[13.5px] font-medium text-white">{d.skill}</p>
                      <span className="shrink-0 text-xs tabular-nums text-[#79839A]">{d.confidence}%</span>
                    </div>
                    <p className="mt-1 text-[13px] leading-5 text-[#9AA3B2]">{d.reason}</p>
                  </li>
                ))}
              </ul>
            </Card>
          </StaggerItem>
          <StaggerItem className="min-w-0">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Context</CardTitle>
                  <CardDescription>Interests, strengths, history</CardDescription>
                </div>
                <Link href="/onboarding" className="text-[13px] font-medium text-[#B9B0FF] hover:text-white">Refresh state</Link>
              </CardHeader>
              <p className="text-[13px] leading-5 text-[#9AA3B2]">{t.interests_note}</p>
              <p className="mt-2 text-[13px] text-[#9AA3B2]">
                <span className="font-medium text-white">Strengths: </span>
                {t.strengths.length > 0 ? t.strengths.join(', ') : 'None yet — strengths emerge as confidence grows.'}
              </p>
              <p className="mt-3 border-t border-white/[0.06] pt-3 text-xs text-[#79839A]">
                {t.latest_snapshot
                  ? <>Snapshot #{t.latest_snapshot.id} · {t.latest_snapshot.reason} · {new Date(t.latest_snapshot.created_at).toLocaleString()}</>
                  : 'No Twin snapshots yet.'}
              </p>
              <div className="mt-4">
                <SnapshotHistory />
              </div>
            </Card>
          </StaggerItem>
        </div>
      </Stagger>
            ),
          },
          { value: 'skills', label: 'Skills & trends', content: <SkillsTab twin={data} /> },
          { value: 'history', label: 'History & evidence', content: <HistoryTab /> },
        ]}
      />
    </div>
  );
}
