import type { Metadata } from 'next';
import { Stagger, StaggerItem } from '@/components/motion/entrance';
import { HomeMatches } from './matches';
import { HomeHeader } from './home-header';
import { HomeGoalCard } from './goal-card';
import { HomeInsight, HomeNextMilestone, HomeSkills, HomeToday } from './panels';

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
            <HomeNextMilestone />
          </StaggerItem>
        </div>
      </Stagger>
    </div>
  );
}
