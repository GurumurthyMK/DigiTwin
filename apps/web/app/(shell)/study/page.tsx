import type { Metadata } from 'next';
import { CheckCircle2, Circle } from 'lucide-react';
import { SectionHeader } from '@/components/shell/section-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { todayPlan } from '@/lib/placeholders';
import { ScopeSwitcher } from './scope-switcher';

export const metadata: Metadata = { title: 'Study' };

const week = [
  { d: 'M', v: 100 }, { d: 'T', v: 100 }, { d: 'W', v: 65 }, { d: 'T', v: 40 }, { d: 'F', v: 0 }, { d: 'S', v: 0 }, { d: 'S', v: 0 },
];

export default function StudyPage() {
  return (
    <div>
      <SectionHeader
        eyebrow="Execution · 3h available"
        title="Study"
        description="Today's adaptive sequence. Completion, rescheduling and analytics arrive in Phase 4."
        action={
          <>
            <Button variant="secondary">Reschedule</Button>
            <Button>Start session</Button>
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <div>
              <CardTitle>Today · 3 hours</CardTitle>
              <CardDescription>Sequence adapts to your energy and evidence</CardDescription>
            </div>
            <ScopeSwitcher />
          </CardHeader>
          <ul className="flex flex-col gap-2">
            {todayPlan.map((t) => (
              <li key={t.id} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                {t.done ? <CheckCircle2 className="size-4 shrink-0 text-[#35D07F]" aria-label="Done" /> : <Circle className="size-4 shrink-0 text-[#5F6879]" aria-label="Pending" />}
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-medium text-white">{t.title}</p>
                  <p className="text-xs text-[#5F6879]">{t.meta}</p>
                </div>
                <Button variant="ghost" size="sm">{t.done ? 'Review' : 'Start'}</Button>
              </li>
            ))}
          </ul>
        </Card>
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>This week</CardTitle>
                <CardDescription>Consistency compounds</CardDescription>
              </div>
              <Badge tone="warning">2 paused</Badge>
            </CardHeader>
            <div className="flex items-end justify-between gap-2" role="img" aria-label="Weekly completion: Monday and Tuesday complete, Wednesday partial">
              {week.map((w, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="flex h-20 w-full items-end rounded-lg bg-white/[0.04] p-1">
                    <div
                      className={`w-full rounded-md ${w.v === 100 ? 'bg-[#35D07F]' : w.v > 0 ? 'bg-gradient-to-t from-[#6D5DFB] to-[#42D9FF]' : 'bg-white/[0.06]'}`}
                      style={{ height: `${Math.max(w.v, 6)}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[#5F6879]">{w.d}</span>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Progress value={58} ariaLabel="Weekly goal progress" />
              <p className="mt-1.5 text-xs text-[#9AA3B2]">58% of weekly goal · 7h 20m focused</p>
            </div>
          </Card>
          <Card>
            <CardTitle>Resources</CardTitle>
            <CardDescription>Curated for today&apos;s sessions</CardDescription>
            <ul className="mt-3 flex flex-col gap-2 text-[13px]">
              <li className="flex justify-between gap-2"><span className="text-white">Gradient descent, visualized</span><span className="shrink-0 text-[#5F6879]">12 min</span></li>
              <li className="flex justify-between gap-2"><span className="text-white">Python generators cheatsheet</span><span className="shrink-0 text-[#5F6879]">6 min</span></li>
              <li className="flex justify-between gap-2"><span className="text-white">Vectors · 3Blue1Brown</span><span className="shrink-0 text-[#5F6879]">18 min</span></li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
