'use client';

import { SectionHeader } from '@/components/shell/section-header';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-store';

export function HomeHeader() {
  const user = useAuth((s) => s.user);
  const firstName = user?.display_name?.split(' ')[0] ?? 'there';
  return (
    <SectionHeader
      eyebrow="Daily command center"
      title={`Good evening, ${firstName}.`}
      description="Your Twin, today's focus, and what needs attention — in one place."
      action={
        <>
          <Button variant="secondary">View plan</Button>
          <Button>Continue studying</Button>
        </>
      }
    />
  );
}
