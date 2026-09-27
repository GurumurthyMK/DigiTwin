'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SectionHeader } from '@/components/shell/section-header';
import { PageEnter } from '@/components/motion/entrance';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { AppNotification } from '@/lib/ecosystem-types';

const toneFor = (kind: string) =>
  kind === 'deadline' ? 'warning' : kind === 'roadmap' ? 'brand' : kind === 'study' ? 'accent' : kind === 'class' || kind === 'tutor' ? 'success' : 'neutral';

/** Backend links are internal deep-links; never render anything else as app navigation. */
function isInternalLink(link: string): boolean {
  return link.startsWith('/') && !link.startsWith('//');
}

export default function NotificationsPage() {
  const token = useAuth((s) => s.token);
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey: ['notifications-full'],
    queryFn: () => api.get<AppNotification[]>('/api/v1/notifications', token),
  });
  const read = useMutation({
    mutationFn: (id: number) => api.patch(`/api/v1/notifications/${id}/read`, {}, token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications-full'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    },
  });
  const readAll = useMutation({
    mutationFn: () => api.post('/api/v1/notifications/read-all', {}, token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications-full'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    },
  });

  return (
    <div>
      <SectionHeader
        eyebrow="Signals"
        title="Notifications"
        description="Deadlines, roadmap changes, study events and Twin updates — deduped, never twice."
        action={<Button variant="secondary" size="sm" loading={readAll.isPending} onClick={() => readAll.mutate()}>Mark all read</Button>}
      />
      <PageEnter>
        {list.isLoading && <SkeletonCard />}
        {list.isError && <ErrorState onRetry={() => list.refetch()} />}
        {list.data && list.data.length === 0 && (
          <EmptyState title="All caught up" description="Matches, deadlines and Twin updates will land here." />
        )}
        {list.data && list.data.length > 0 && (
          <ul className="flex max-w-2xl flex-col gap-2">
            {list.data.map((n) => (
              <li key={n.id}>
                <Card className={n.read_at === null ? 'border-[rgba(109,93,251,0.3)]' : undefined}>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={toneFor(n.kind) as 'warning' | 'brand' | 'accent' | 'success' | 'neutral'}>{n.kind}</Badge>
                    <span className="text-xs text-[#79839A]">{new Date(n.created_at).toLocaleString()}</span>
                    {n.read_at === null && (
                      <button type="button" onClick={() => read.mutate(n.id)} className="ml-auto text-xs font-medium text-[#B9B0FF] hover:text-white">
                        Mark read
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 text-[14px] font-semibold text-white">{n.title}</p>
                  {n.body && <p className="mt-1 text-[13px] leading-5 text-[#9AA3B2]">{n.body}</p>}
                  {n.link && isInternalLink(n.link) && (
                    <Link href={n.link} className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-[#B9B0FF] hover:text-white">
                      Open <ArrowRight className="size-3.5" aria-hidden />
                    </Link>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </PageEnter>
    </div>
  );
}
