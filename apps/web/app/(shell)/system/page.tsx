import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Bell, Heart, Search } from 'lucide-react';
import { SectionHeader } from '@/components/shell/section-header';
import { PageEnter, Stagger, StaggerItem } from '@/components/motion/entrance';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle, GlassCard } from '@/components/ui/card';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { ModalDemoButton } from '@/components/ui/modal';
import { Progress, ProgressRing } from '@/components/ui/progress';
import { Select } from '@/components/ui/select';
import { Skeleton, SkeletonCard } from '@/components/ui/skeleton';
import { Tabs } from '@/components/ui/tabs';
import { Tooltip } from '@/components/ui/tooltip';
import { SystemToastButtons } from './toast-buttons';
import { SystemInteractiveDemos } from './system-demos';

export const metadata: Metadata = { title: 'Design System' };

export default function SystemPage() {
  // Developer inventory only — not part of the shipped product surface.
  if (process.env.NODE_ENV === 'production') notFound();
  return (
    <div>
      <SectionHeader
        eyebrow="Foundation"
        title="Design system"
        description="Live inventory of DigiTwin tokens, primitives and motion. Every component below is reusable — extend before adding new ones."
      />
      <Stagger>
        <div className="grid gap-4 lg:grid-cols-2">
          <StaggerItem>
            <Card>
              <CardHeader><div><CardTitle>Buttons</CardTitle><CardDescription>Variants · sizes · loading</CardDescription></div></CardHeader>
              <div className="flex flex-wrap gap-2">
                <Button>Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="subtle">Subtle</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
                <Button loading>Loading</Button>
                <Button size="sm">Small</Button>
              </div>
              <div className="mt-3 flex gap-2">
                <IconButton label="Search"><Search /></IconButton>
                <IconButton label="Notifications"><Bell /></IconButton>
                <IconButton label="Favorite" size="sm"><Heart /></IconButton>
              </div>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <GlassCard>
              <CardHeader><div><CardTitle>Glass surface</CardTitle><CardDescription>Restrained blur for hero moments only</CardDescription></div><Badge tone="accent">Glass</Badge></CardHeader>
              <p className="text-sm text-[#9AA3B2]">Glass supports hierarchy — it never covers the whole interface. Pair with a single controlled gradient wash.</p>
              <div className="mt-3 flex items-center gap-4">
                <ProgressRing value={68} />
                <div className="flex-1"><Progress value={68} ariaLabel="Showcase progress" /></div>
              </div>
            </GlassCard>
          </StaggerItem>
          <StaggerItem>
            <Card>
              <CardHeader><div><CardTitle>Badges · Avatar · Tooltip</CardTitle><CardDescription>Status language</CardDescription></div></CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">In progress</Badge>
                <Badge tone="success">Healthy</Badge>
                <Badge tone="warning">Paused</Badge>
                <Badge tone="danger">At risk</Badge>
                <Badge tone="neutral">Locked</Badge>
                <Avatar name="Aarav Sharma" />
                <Tooltip label="Helpful context appears here."><Button variant="secondary" size="sm">Hover me</Button></Tooltip>
              </div>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card>
              <CardHeader><div><CardTitle>Inputs · Select · Tabs</CardTitle><CardDescription>Forms with labels and hints</CardDescription></div></CardHeader>
              <div className="grid gap-3">
                <Input label="Goal" placeholder="Become an AI Engineer" hint="Example input with hint text." />
                <Select label="Timeline" options={[{ value: '6', label: '6 months' }, { value: '10', label: '10 months' }, { value: '12', label: '12 months' }]} />
                <Tabs defaultValue="a" items={[{ value: 'a', label: 'Day' }, { value: 'b', label: 'Week' }, { value: 'c', label: 'Month' }]} />
              </div>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card>
              <CardHeader><div><CardTitle>Overlays · Feedback</CardTitle><CardDescription>Modal · sheet · toast</CardDescription></div></CardHeader>
              <div className="flex flex-wrap items-center gap-4">
                <ModalDemoButton />
                <ModalDemoButton sheet />
                <SystemToastButtons />
              </div>
              <p className="mt-4 text-xs text-[#79839A]">Density control, empty and error state previews below.</p>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <div className="flex flex-col gap-4">
              <SkeletonCard />
              <div className="rounded-2xl border border-white/[0.07] bg-[#11141B] p-4">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="mt-2 h-3 w-1/2" />
              </div>
            </div>
          </StaggerItem>
        </div>
        <StaggerItem>
          <SystemInteractiveDemos />
        </StaggerItem>
      </Stagger>
      <PageEnter delay={0.05}>
        <p className="mt-6 text-xs text-[#79839A]">Motion respects <code className="text-[#9AA3B2]">prefers-reduced-motion</code> globally — entrance, progress, modal and toast all collapse to instant fades.</p>
      </PageEnter>
    </div>
  );
}
