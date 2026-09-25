import type { Metadata } from 'next';
import { ArrowRight, CalendarDays, CheckCircle2, Circle, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { PageEnter, Stagger, StaggerItem } from '@/components/motion/entrance';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { opportunities, skills, todayPlan, twinInsight } from '@/lib/placeholders';
import { HomeHeader } from './home-header';
import { HomeGoalCard } from './goal-card';

export const metadata: Metadata = { title: 'Home' };

export default function HomePage() {
  return (
    <div>
      <HomeHeader />

      <Stagger>
        <div className="grid gap-4 lg:grid-cols-3">
          <StaggerItem>
            <HomeGoalCard />
          </StaggerItem>

          <StaggerItem>
            <Card className="h-full">
              <CardHeader>
                <div>
                  <CardTitle>Today&apos;s plan</CardTitle>
                  <CardDescription>Adaptive sequence · updates as you complete sessions</CardDescription>
                </div>
                <Badge tone="brand">3h total</Badge>
              </CardHeader>
              <ul className="flex flex-col gap-1">
                {todayPlan.map((t) => (
                  <li
                    key={t.id}
                    className={`flex items-center gap-3 rounded-xl px-2.5 py-2.5 ${t.active ? 'bg-[rgba(109,93,251,0.12)] ring-1 ring-[rgba(109,93,251,0.3)]' : ''}`}
                  >
                    {t.done ? (
                      <CheckCircle2 className="size-4 shrink-0 text-[#35D07F]" aria-label="Completed" />
                    ) : (
                      <Circle className="size-4 shrink-0 text-[#5F6879]" aria-label="Not started" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-[13.5px] font-medium ${t.done ? 'text-[#5F6879] line-through' : 'text-white'}`}>{t.title}</p>
                      <p className="truncate text-xs text-[#5F6879]">{t.meta}</p>
                    </div>
                    {t.active && <Badge tone="accent">Up next</Badge>}
                  </li>
                ))}
              </ul>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card className="h-full border-[rgba(66,217,255,0.18)] bg-gradient-to-b from-[rgba(66,217,255,0.06)] to-transparent">
              <CardHeader>
                <div>
                  <CardTitle>Twin insight</CardTitle>
                  <CardDescription>Why DigiTwin thinks this</CardDescription>
                </div>
                <Sparkles className="size-4 text-[#42D9FF]" aria-hidden />
              </CardHeader>
              <p className="text-sm font-medium text-white">{twinInsight.title}</p>
              <p className="mt-1.5 text-[13px] leading-5 text-[#9AA3B2]">{twinInsight.body}</p>
              <p className="mt-3 text-xs text-[#5F6879]">{twinInsight.confidence}</p>
              <Link href="/twin" className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#B9B0FF] hover:text-white">
                Open Digital Twin <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Card>
          </StaggerItem>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <StaggerItem>
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Skill status</CardTitle>
                  <CardDescription>Confidence-weighted · from 28 evidence signals</CardDescription>
                </div>
              </CardHeader>
              <ul className="flex flex-col gap-3.5">
                {skills.map((s) => (
                  <li key={s.name}>
                    <div className="mb-1.5 flex items-baseline justify-between">
                      <span className="text-[13px] font-medium text-white">{s.name}</span>
                      <span className="text-xs text-[#5F6879]">{s.trend}</span>
                    </div>
                    <Progress value={s.level} ariaLabel={`${s.name} proficiency`} />
                  </li>
                ))}
              </ul>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Relevant opportunities</CardTitle>
                  <CardDescription>Matched against your Twin state</CardDescription>
                </div>
                <Link href="/opportunities" className="inline-flex items-center gap-1 text-[13px] font-medium text-[#B9B0FF] hover:text-white">
                  All <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </CardHeader>
              <ul className="flex flex-col gap-2.5">
                {opportunities.slice(0, 2).map((o) => (
                  <li key={o.id} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                    <span className="text-lg font-bold tracking-tight text-white">{o.match}<span className="text-xs text-[#5F6879]">%</span></span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-white">{o.title}</p>
                      <p className="truncate text-xs text-[#5F6879]">{o.meta}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card className="flex h-full flex-col">
              <CardHeader>
                <div>
                  <CardTitle>Upcoming</CardTitle>
                  <CardDescription>Schedule placeholders</CardDescription>
                </div>
                <CalendarDays className="size-4 text-[#9AA3B2]" aria-hidden />
              </CardHeader>
              <ul className="flex flex-col gap-2.5 text-[13px]">
                <li className="flex justify-between gap-2"><span className="text-white">Milestone review: Core ML</span><span className="shrink-0 text-[#5F6879]">Thu</span></li>
                <li className="flex justify-between gap-2"><span className="text-white">Practice set: SQL joins</span><span className="shrink-0 text-[#5F6879]">Fri</span></li>
                <li className="flex justify-between gap-2"><span className="text-white">Weekly reflection</span><span className="shrink-0 text-[#5F6879]">Sun</span></li>
              </ul>
              <PageEnter delay={0.1}>
                <Link href="/ai" className="mt-auto inline-flex items-center gap-2 pt-5 text-[13px] font-medium text-[#B9B0FF] hover:text-white">
                  <Sparkles className="size-3.5" aria-hidden /> Ask DigiTwin anything
                </Link>
              </PageEnter>
            </Card>
          </StaggerItem>
        </div>
      </Stagger>
    </div>
  );
}
