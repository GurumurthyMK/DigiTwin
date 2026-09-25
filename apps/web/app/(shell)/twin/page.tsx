import type { Metadata } from 'next';
import { BrainCircuit, ShieldCheck, History } from 'lucide-react';
import { SectionHeader } from '@/components/shell/section-header';
import { Stagger, StaggerItem } from '@/components/motion/entrance';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle, GlassCard } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { skills, twinInsight } from '@/lib/placeholders';

export const metadata: Metadata = { title: 'Digital Twin' };

export default function TwinPage() {
  return (
    <div>
      <SectionHeader
        eyebrow="State layer · updated 2h ago"
        title="Digital Twin"
        description="A living representation of skills, habits and trajectory. Live state and evidence arrive in Phase 2."
        action={<Badge tone="brand"><ShieldCheck className="size-3" aria-hidden /> Explainable</Badge>}
      />
      <Stagger>
        <div className="grid gap-4 lg:grid-cols-3">
          <StaggerItem className="lg:col-span-2">
            <GlassCard>
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#6D5DFB] to-[#42D9FF]">
                  <BrainCircuit className="size-5 text-white" aria-hidden />
                </span>
                <div>
                  <h2 className="text-[16px] font-semibold text-white">Twin snapshot</h2>
                  <p className="text-[13px] text-[#9AA3B2]">Goal alignment 81% · Consistency 74% · Momentum rising</p>
                </div>
                <Badge tone="success" className="ml-auto">Healthy</Badge>
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {skills.map((s) => (
                  <div key={s.name}>
                    <div className="mb-1.5 flex items-baseline justify-between">
                      <span className="text-[13.5px] font-medium text-white">{s.name}</span>
                      <span className="text-xs tabular-nums text-[#9AA3B2]">{s.level}%</span>
                    </div>
                    <Progress value={s.level} ariaLabel={`${s.name} confidence`} />
                    <p className="mt-1 text-xs text-[#5F6879]">{s.trend}</p>
                  </div>
                ))}
              </div>
            </GlassCard>
          </StaggerItem>
          <StaggerItem>
            <Card className="h-full">
              <CardHeader>
                <div>
                  <CardTitle>Why DigiTwin thinks this</CardTitle>
                  <CardDescription>Evidence trail</CardDescription>
                </div>
              </CardHeader>
              <p className="text-sm font-medium text-white">{twinInsight.title}</p>
              <p className="mt-1.5 text-[13px] leading-5 text-[#9AA3B2]">{twinInsight.body}</p>
              <ul className="mt-4 flex flex-col gap-2 border-t border-white/[0.06] pt-4 text-[13px]">
                <li className="flex gap-2"><History className="mt-0.5 size-3.5 shrink-0 text-[#5F6879]" aria-hidden /><span className="text-[#9AA3B2]">28 evening sessions · 91% completion</span></li>
                <li className="flex gap-2"><History className="mt-0.5 size-3.5 shrink-0 text-[#5F6879]" aria-hidden /><span className="text-[#9AA3B2]">9 morning sessions · 39% completion</span></li>
                <li className="flex gap-2"><History className="mt-0.5 size-3.5 shrink-0 text-[#5F6879]" aria-hidden /><span className="text-[#9AA3B2]">ML quiz scores +18% after spaced review</span></li>
              </ul>
            </Card>
          </StaggerItem>
        </div>
        <StaggerItem>
          <Card className="mt-4">
            <CardHeader>
              <div>
                <CardTitle>Habits & signals</CardTitle>
                <CardDescription>Behavioral inputs the Twin learns from</CardDescription>
              </div>
            </CardHeader>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { k: 'Consistency', v: '12-day streak', d: 'Best window 19:00–22:00' },
                { k: 'Depth', v: '52 min avg session', d: '+11 min vs last month' },
                { k: 'Reflection', v: '4.2 / week', d: 'Correlates with retention' },
              ].map((h) => (
                <div key={h.k} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <p className="text-xs uppercase tracking-[0.08em] text-[#5F6879]">{h.k}</p>
                  <p className="mt-1 text-[15px] font-semibold text-white">{h.v}</p>
                  <p className="mt-0.5 text-xs text-[#9AA3B2]">{h.d}</p>
                </div>
              ))}
            </div>
          </Card>
        </StaggerItem>
      </Stagger>
    </div>
  );
}
