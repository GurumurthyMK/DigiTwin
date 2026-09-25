import type { Metadata } from 'next';
import { CalendarDays, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { PageEnter, Stagger, StaggerItem } from '@/components/motion/entrance';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { HomeMatches } from './matches';
import { HomeHeader } from './home-header';
import { HomeGoalCard } from './goal-card';
import { HomeInsight, HomeSkills, HomeToday } from './panels';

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
            <HomeToday />
          </StaggerItem>

          <StaggerItem>
            <HomeInsight />
          </StaggerItem>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <StaggerItem>
            <HomeSkills />
          </StaggerItem>

          <StaggerItem>
            <HomeMatches />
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
                <li className="flex justify-between gap-2"><span className="text-white">Milestone review: Core ML</span><span className="shrink-0 text-[#79839A]">Thu</span></li>
                <li className="flex justify-between gap-2"><span className="text-white">Practice set: SQL joins</span><span className="shrink-0 text-[#79839A]">Fri</span></li>
                <li className="flex justify-between gap-2"><span className="text-white">Weekly reflection</span><span className="shrink-0 text-[#79839A]">Sun</span></li>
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
