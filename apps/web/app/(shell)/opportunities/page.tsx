import type { Metadata } from 'next';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { SectionHeader } from '@/components/shell/section-header';
import { Stagger, StaggerItem } from '@/components/motion/entrance';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Tabs } from '@/components/ui/tabs';
import { opportunities } from '@/lib/placeholders';

export const metadata: Metadata = { title: 'Opportunities' };

function matchTone(m: number) {
  return m >= 85 ? 'success' : m >= 75 ? 'brand' : 'neutral';
}

function OpportunityCard({ o }: { o: (typeof opportunities)[number] }) {
  return (
    <Card className="flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <Badge tone={matchTone(o.match) as 'success' | 'brand' | 'neutral'}>{o.match}% match</Badge>
        <span className="inline-flex items-center gap-1 text-xs text-[#5F6879]">
          <MapPin className="size-3" aria-hidden /> {o.meta.split('·')[0]}
        </span>
      </div>
      <CardTitle className="mt-2.5">{o.title}</CardTitle>
      <CardDescription>{o.meta}</CardDescription>
      <div className="mt-3 rounded-lg bg-white/[0.03] p-2.5 text-xs leading-5 text-[#9AA3B2]">
        <span className="font-medium text-white">Why you: </span>
        Python skill · Backend experience
        <br />
        <span className="font-medium text-white">Gap to close: </span>
        {o.gap}
      </div>
      <div className="mt-4 flex gap-2">
        <Button size="sm" className="flex-1">View details <ArrowUpRight aria-hidden /></Button>
        <Button size="sm" variant="secondary">Save</Button>
      </div>
    </Card>
  );
}

export default function OpportunitiesPage() {
  return (
    <div>
      <SectionHeader
        eyebrow="Matched to your Twin"
        title="Opportunities"
        description="Every listing is scored against your skills with explicit reasoning. Live matching arrives in Phase 5."
        action={<Button variant="secondary">How matching works</Button>}
      />
      <Tabs
        defaultValue="all"
        items={[
          {
            value: 'all',
            label: 'Recommended',
            content: (
              <Stagger>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {opportunities.map((o) => (
                    <StaggerItem key={o.id}>
                      <OpportunityCard o={o} />
                    </StaggerItem>
                  ))}
                </div>
              </Stagger>
            ),
          },
          { value: 'internships', label: 'Internships', content: <p className="text-sm text-[#9AA3B2]">Filtered view arrives in Phase 5. Showing recommended for now.</p> },
          { value: 'events', label: 'Events', content: <p className="text-sm text-[#9AA3B2]">Filtered view arrives in Phase 5. Showing recommended for now.</p> },
        ]}
      />
    </div>
  );
}
