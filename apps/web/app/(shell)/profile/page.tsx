'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SectionHeader } from '@/components/shell/section-header';
import { PageEnter } from '@/components/motion/entrance';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { useTwin } from '@/components/providers';
import { useAuth } from '@/lib/auth-store';

export default function ProfilePage() {
  const twinQuery = useTwin();
  const user = useAuth((s) => s.user);
  const router = useRouter();

  if (twinQuery.isLoading) {
    return (
      <div>
        <SectionHeader eyebrow="Identity" title="Profile" />
        <SkeletonCard />
      </div>
    );
  }
  if (twinQuery.isError) {
    return (
      <div>
        <SectionHeader eyebrow="Identity" title="Profile" />
        <ErrorState onRetry={() => twinQuery.refetch()} />
      </div>
    );
  }

  const data = twinQuery.data;
  if (!data) {
    return (
      <div>
        <SectionHeader eyebrow="Identity" title="Profile" />
        <ErrorState onRetry={() => twinQuery.refetch()} />
      </div>
    );
  }
  const edu = data.education;
  const goal = data.goal;
  const p = data.profile;
  const rows: [string, string][] = [
    ['University', edu?.university ?? '—'],
    ['Degree', edu ? `${edu.degree} · ${edu.department}` : '—'],
    ['Year / Semester', edu ? `Year ${edu.year} · Semester ${edu.semester}` : '—'],
    ['Goal', goal ? `${goal.target_role} · ${goal.timeline_months} months` : '—'],
    ['Availability', p ? `${p.weekday_hours}h weekdays · ${p.weekend_hours}h weekends` : '—'],
    ['Learning style', p?.study_style || p?.learning_formats.join(', ') || '—'],
  ];

  return (
    <div>
      <SectionHeader
        eyebrow="Identity"
        title="Profile"
        description="The inputs your Twin is built from. Refresh them any time — each update freezes a new snapshot."
        action={<Link href="/onboarding" className="inline-flex h-10 items-center rounded-xl bg-white/[0.06] px-4 text-[13.5px] font-medium text-white hover:bg-white/[0.09]">Update via setup</Link>}
      />
      <PageEnter>
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="flex items-start gap-4">
            <Avatar name={user?.display_name ?? 'Student'} size="lg" />
            <div>
              <h2 className="text-[16px] font-semibold text-white">{user?.display_name}</h2>
              <p className="mt-0.5 text-[13px] text-[#9AA3B2]">{user?.email}</p>
              <div className="mt-2.5 flex gap-1.5">
                <Badge tone="brand">{data.twin.stage}</Badge>
                <Badge tone="neutral">{Math.round(data.profile_completeness * 100)}% complete</Badge>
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
                  <dt className="text-xs uppercase tracking-[0.06em] text-[#79839A]">{k}</dt>
                  <dd className="mt-0.5 text-[13.5px] text-white">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4">
              <Progress value={data.profile_completeness * 100} ariaLabel="Profile completeness" />
            </div>
          </Card>
        </div>
        {!data.education && (
          <div className="mt-4">
            <EmptyState title="Incomplete profile" description="Some sections are missing. Run the setup again to fill the gaps." actionLabel="Open setup" onAction={() => router.push('/onboarding')} />
          </div>
        )}
      </PageEnter>
    </div>
  );
}
