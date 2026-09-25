import type { Metadata } from 'next';
import { SectionHeader } from '@/components/shell/section-header';
import { PageEnter } from '@/components/motion/entrance';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { student } from '@/lib/placeholders';

export const metadata: Metadata = { title: 'Profile' };

const rows: [string, string][] = [
  ['University', 'Indian Institute of Technology, Delhi'],
  ['Degree', 'B.Tech · Computer Science'],
  ['Year / Semester', 'Year 2 · Semester 4'],
  ['Goal', 'AI Engineer · 10 months'],
  ['Availability', '2h weekdays · 4h weekends · evenings'],
  ['Learning style', 'Visual · practice-first'],
];

export default function ProfilePage() {
  return (
    <div>
      <SectionHeader
        eyebrow="Identity"
        title="Profile"
        description="The inputs your Twin is built from. Editing and onboarding arrive in Phase 2."
        action={<Button variant="secondary">Edit profile</Button>}
      />
      <PageEnter>
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="flex items-start gap-4">
            <Avatar name={student.name} size="lg" />
            <div>
              <h2 className="text-[16px] font-semibold text-white">{student.name}</h2>
              <p className="mt-0.5 text-[13px] text-[#9AA3B2]">CS · Year 2 · Aspiring AI Engineer</p>
              <div className="mt-2.5 flex gap-1.5">
                <Badge tone="brand">On track</Badge>
                <Badge tone="neutral">12-day streak</Badge>
              </div>
            </div>
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader>
              <div>
                <CardTitle>Foundations</CardTitle>
                <CardDescription>Education, goal and availability snapshot</CardDescription>
              </div>
            </CardHeader>
            <dl className="grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs uppercase tracking-[0.06em] text-[#5F6879]">{k}</dt>
                  <dd className="mt-0.5 text-[13.5px] text-white">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </PageEnter>
    </div>
  );
}
