import type { Metadata } from 'next';
import { Lock, CheckCircle2, Loader } from 'lucide-react';
import { SectionHeader } from '@/components/shell/section-header';
import { Stagger, StaggerItem } from '@/components/motion/entrance';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Tabs } from '@/components/ui/tabs';
import { roadmapPhases } from '@/lib/placeholders';

export const metadata: Metadata = { title: 'Roadmap' };

const toneFor = (status: string) =>
  status === 'Complete' ? 'success' : status === 'In progress' ? 'brand' : 'neutral';

export default function RoadmapPage() {
  return (
    <div>
      <SectionHeader
        eyebrow="Trajectory · AI Engineer"
        title="Roadmap"
        description="Four phases from current state to goal. Structural preview — generation and adaptation arrive in Phase 3."
        action={<Button variant="secondary">Why this path?</Button>}
      />
      <Tabs
        defaultValue="overview"
        items={[
          {
            value: 'overview',
            label: 'Overview',
            content: (
              <Stagger>
                <ol className="relative flex flex-col gap-4 before:absolute before:bottom-4 before:left-[27px] before:top-4 before:w-px before:bg-white/10">
                  {roadmapPhases.map((p, i) => (
                    <StaggerItem key={p.id}>
                      <li className="relative flex gap-4">
                        <span className="z-10 flex size-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#171B24] text-[13px] font-semibold text-white">
                          {p.status === 'Complete' ? <CheckCircle2 className="size-4 text-[#35D07F]" aria-label="Complete" /> : p.status === 'In progress' ? <Loader className="size-4 animate-spin text-[#B9B0FF]" aria-label="In progress" /> : <Lock className="size-4 text-[#5F6879]" aria-label="Locked" />}
                        </span>
                        <Card className="flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs text-[#5F6879]">Phase {i + 1}</span>
                            <Badge tone={toneFor(p.status) as 'success' | 'brand' | 'neutral'}>{p.status}</Badge>
                          </div>
                          <h2 className="mt-1 text-[16px] font-semibold text-white">{p.title}</h2>
                          <p className="mt-0.5 text-[13px] text-[#9AA3B2]">{p.meta}</p>
                          <div className="mt-3 flex items-center gap-3">
                            <Progress value={p.progress} className="flex-1" ariaLabel={`${p.title} progress`} />
                            <span className="text-xs tabular-nums text-[#9AA3B2]">{p.progress}%</span>
                          </div>
                        </Card>
                      </li>
                    </StaggerItem>
                  ))}
                </ol>
              </Stagger>
            ),
          },
          { value: 'skills', label: 'Skill graph', content: <SkillGraphPlaceholder /> },
          { value: 'history', label: 'Adaptations', content: <AdaptationsPlaceholder /> },
        ]}
      />
    </div>
  );
}

function SkillGraphPlaceholder() {
  return (
    <Card>
      <h2 className="text-[15px] font-semibold text-white">Skill dependencies</h2>
      <p className="mt-1 text-[13px] text-[#9AA3B2]">Interactive graph arrives in Phase 3. Preview of the dependency chain:</p>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px]" aria-label="Skill dependency chain preview">
        {['Python', 'Math', 'Statistics', 'Core ML', 'Deep Learning', 'Applied AI'].map((s, i, arr) => (
          <span key={s} className="flex items-center gap-2">
            <span className={`rounded-lg border px-3 py-1.5 ${i < 3 ? 'border-[rgba(53,208,127,0.3)] bg-[rgba(53,208,127,0.08)] text-white' : i === 3 ? 'border-[rgba(109,93,251,0.4)] bg-[rgba(109,93,251,0.14)] text-white' : 'border-white/10 bg-white/[0.03] text-[#9AA3B2]'}`}>{s}</span>
            {i < arr.length - 1 && <span className="text-[#5F6879]" aria-hidden>→</span>}
          </span>
        ))}
      </div>
    </Card>
  );
}

function AdaptationsPlaceholder() {
  return (
    <Card>
      <h2 className="text-[15px] font-semibold text-white">No adaptations yet</h2>
      <p className="mt-1 max-w-xl text-[13px] leading-5 text-[#9AA3B2]">
        When evidence shows a prerequisite gap or a pace change, DigiTwin will propose trajectory updates here with reasoning. Adaptation engine arrives in Phase 3.
      </p>
    </Card>
  );
}
