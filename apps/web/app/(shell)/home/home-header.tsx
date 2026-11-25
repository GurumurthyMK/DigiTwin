'use client';

import Link from 'next/link';
import { SectionHeader } from '@/components/shell/section-header';
import { buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-store';
import { cn } from '@/lib/utils';

export function HomeHeader() {
  const user = useAuth((s) => s.user);
  const firstName = user?.display_name?.split(' ')[0] ?? 'there';
  return (
    <SectionHeader
      eyebrow="Daily command center"
      title={`Welcome back, ${firstName}.`}
      description="Your Twin, today's focus, and what needs attention — in one place."
      action={
        <>
          <Link href="/study?view=week" className={cn(buttonVariants({ variant: 'secondary' }))}>
            View plan
          </Link>
          <Link href="/study?view=today" className={cn(buttonVariants())}>
            Continue studying
          </Link>
        </>
      }
    />
  );
}
