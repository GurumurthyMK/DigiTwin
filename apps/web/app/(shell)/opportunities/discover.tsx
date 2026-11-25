'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Bookmark, BookmarkCheck, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { BottomSheet } from '@/components/ui/modal';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { useToast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { MatchedOpportunity } from '@/lib/ecosystem-types';
import { cn } from '@/lib/utils';

const TYPES = ['all', 'internship', 'job', 'competition', 'scholarship', 'event'] as const;

export function DiscoverTab() {
  const token = useAuth((s) => s.token);
  const [type, setType] = useState<(typeof TYPES)[number]>('all');
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [sort, setSort] = useState<'relevance' | 'deadline'>('relevance');
  const [focusId, setFocusId] = useState<number | null>(null);
  const params = useSearchParams();

  // Deep link: /opportunities?focus=<id> (used by notification links).
  useEffect(() => {
    const focus = params.get('focus');
    if (focus && /^\d+$/.test(focus)) setFocusId(Number(focus));
  }, [params]);

  const list = useQuery({
    queryKey: ['opportunities', type, submitted, sort],
    queryFn: () => {
      const params = new URLSearchParams({ sort });
      if (type !== 'all') params.set('type', type);
      if (submitted) params.set('q', submitted);
      return api.get<MatchedOpportunity[]>(`/api/v1/opportunities?${params}`, token);
    },
  });

  return (
    <div>
      <form
        className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(query.trim());
        }}
      >
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Opportunity type">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              aria-pressed={type === t}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors',
                type === t
                  ? 'border-[rgba(109,93,251,0.5)] bg-[rgba(109,93,251,0.18)] text-white'
                  : 'border-white/10 bg-white/[0.03] text-[#9AA3B2] hover:text-white',
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex gap-2 sm:ml-auto">
          <Input placeholder="Search…" aria-label="Search opportunities" value={query} onChange={(e) => setQuery(e.target.value)} className="sm:w-52" />
          <select
            aria-label="Sort opportunities"
            value={sort}
            onChange={(e) => setSort(e.target.value as 'relevance' | 'deadline')}
            className="h-10 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-[13px] text-white focus:outline-none"
          >
            <option value="relevance" className="bg-[#171B24]">Best match</option>
            <option value="deadline" className="bg-[#171B24]">Deadline</option>
          </select>
          <Button size="sm" variant="secondary" type="submit">Search</Button>
        </div>
      </form>

      {list.isLoading && <div className="grid gap-4 md:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>}
      {list.isError && <ErrorState onRetry={() => list.refetch()} />}
      {list.data && list.data.length === 0 && (
        <EmptyState title="No matches" description="Nothing in the catalog fits these filters right now. Saved items and new listings appear here." />
      )}
      {list.data && list.data.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.data.map((o) => <OpportunityCard key={o.id} opp={o} onOpen={() => setFocusId(o.id)} />)}
        </div>
      )}
      <OpportunityDetailSheet opportunityId={focusId} onClose={() => setFocusId(null)} />
    </div>
  );
}

export function OpportunityCard({ opp, onOpen }: { opp: MatchedOpportunity; onOpen?: () => void }) {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const token = useAuth((s) => s.token);
  const save = useMutation({
    mutationFn: () =>
      opp.saved
        ? api.delete(`/api/v1/opportunities/${opp.id}/save`, token)
        : api.post(`/api/v1/opportunities/${opp.id}/save`, {}, token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      void queryClient.invalidateQueries({ queryKey: ['opportunities-saved'] });
    },
    onError: (e) => notify({ title: 'Save failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });

  return (
    <Card className="flex min-w-0 flex-col">
      <div className="flex items-start justify-between gap-3">
        <span className="flex items-baseline gap-1">
          <span className="text-xl font-bold tabular-nums tracking-tight text-white">{opp.relevance}</span>
          <span className="text-xs text-[#79839A]">% match</span>
        </span>
        <button
          type="button"
          onClick={() => save.mutate()}
          disabled={save.isPending}
          aria-label={opp.saved ? `Unsave ${opp.title}` : `Save ${opp.title}`}
          aria-pressed={opp.saved}
          className="rounded-lg p-1.5 text-[#9AA3B2] hover:bg-white/[0.06] hover:text-white"
        >
          {opp.saved ? <BookmarkCheck className="size-4 text-[#B9B0FF]" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
        </button>
      </div>
      <button type="button" onClick={onOpen} className="mt-1 text-left">
        <CardTitle className="hover:underline">{opp.title}</CardTitle>
      </button>
      <CardDescription>{opp.organization} · {opp.type}</CardDescription>
      <p className="mt-1 flex items-center gap-1 text-xs text-[#79839A]">
        <MapPin className="size-3" aria-hidden /> {opp.remote ? 'Remote' : opp.location || 'Location TBA'}
        {opp.deadline && <span> · due {opp.deadline}</span>}
      </p>
      {!opp.eligible && opp.ineligible_reason && (
        <p className="mt-2 rounded-lg bg-[rgba(255,184,77,0.08)] px-2.5 py-1.5 text-xs text-[#FFC878]">{opp.ineligible_reason}</p>
      )}
      {opp.because.length > 0 && (
        <p className="mt-2 truncate text-xs text-[#9AA3B2]" title={opp.because.join(' · ')}>
          <span className="font-medium text-white">Why: </span>{opp.because.slice(0, 2).join(' · ')}
        </p>
      )}
      {opp.gaps.length > 0 && (
        <p className="mt-1 truncate text-xs text-[#79839A]" title={opp.gaps.join(' · ')}>
          <span className="font-medium">Gap: </span>{opp.gaps[0]}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        {opp.saved_status === 'applied' ? (
          <Badge tone="success">applied</Badge>
        ) : (
          <Button size="sm" variant="secondary" onClick={onOpen} className="flex-1">Details <ArrowUpRight aria-hidden /></Button>
        )}
      </div>
    </Card>
  );
}

export function OpportunityDetailSheet({ opportunityId, onClose }: { opportunityId: number | null; onClose: () => void }) {
  const token = useAuth((s) => s.token);
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const detail = useQuery({
    queryKey: ['opportunity', opportunityId],
    queryFn: () => api.get<MatchedOpportunity>(`/api/v1/opportunities/${opportunityId}`, token),
    enabled: opportunityId !== null,
  });
  const mutate = useMutation({
    mutationFn: ({ action, payload }: { action: string; payload: unknown }) =>
      action === 'delete'
        ? api.delete(`/api/v1/opportunities/${opportunityId}/save`, token)
        : api.post(`/api/v1/opportunities/${opportunityId}/save`, payload ?? {}, token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      void queryClient.invalidateQueries({ queryKey: ['opportunities-saved'] });
      void queryClient.invalidateQueries({ queryKey: ['opportunity', opportunityId] });
    },
    onError: (e) => notify({ title: 'Update failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  const mark = useMutation({
    mutationFn: (status: string) => api.patch(`/api/v1/opportunities/${opportunityId}/save`, { status }, token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      void queryClient.invalidateQueries({ queryKey: ['opportunities-saved'] });
      void queryClient.invalidateQueries({ queryKey: ['opportunity', opportunityId] });
      notify({ title: 'Marked as applied', description: 'Good luck — the Twin keeps building evidence either way.', tone: 'success' });
    },
    onError: (e) => notify({ title: 'Update failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });

  const opp = detail.data;
  return (
    <BottomSheet open={opportunityId !== null} onOpenChange={(v) => { if (!v) onClose(); }} title={opp?.title ?? 'Opportunity'}>
      {detail.isLoading && <p className="text-sm text-[#9AA3B2]">Loading…</p>}
      {detail.isError && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-[#9AA3B2]">Couldn’t load this opportunity.</p>
          <Button size="sm" variant="secondary" onClick={() => detail.refetch()}>Try again</Button>
        </div>
      )}
      {opp && (
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={opp.eligible ? 'success' : 'warning'}>{opp.relevance}% match</Badge>
            <Badge tone="neutral">{opp.type}</Badge>
            {opp.expired && <Badge tone="danger">expired</Badge>}
            {opp.deadline && !opp.expired && <Badge tone="neutral">due {opp.deadline}</Badge>}
          </div>
          <p className="mt-2 text-sm text-[#9AA3B2]">{opp.organization} · {opp.remote ? 'Remote' : opp.location}</p>
          {opp.description && <p className="mt-2 text-[13.5px] leading-6 text-white">{opp.description}</p>}
          {!opp.eligible && opp.ineligible_reason && (
            <p className="mt-3 rounded-xl border border-[rgba(255,184,77,0.3)] bg-[rgba(255,184,77,0.08)] px-3.5 py-2.5 text-[13px] text-[#FFC878]">{opp.ineligible_reason}</p>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#79839A]">Because</p>
              <ul className="mt-1.5 flex flex-col gap-1">
                {opp.because.map((b, i) => <li key={i} className="text-[13px] text-white">· {b}</li>)}
                {opp.because.length === 0 && <li className="text-[13px] text-[#79839A]">No stated requirements overlap yet.</li>}
              </ul>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#79839A]">Gaps to close</p>
              <ul className="mt-1.5 flex flex-col gap-1">
                {opp.gaps.map((g, i) => <li key={i} className="text-[13px] text-[#9AA3B2]">· {g}</li>)}
                {opp.gaps.length === 0 && <li className="text-[13px] text-[#79839A]">None — you cover the stated bar.</li>}
              </ul>
            </div>
          </div>
          <p className="mt-3 text-xs text-[#79839A]">Relevance is weighted skill overlap plus small disclosed bonuses — capped at 99, never an objective score.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {opp.saved ? (
              <>
                {opp.saved_status !== 'applied' && <Button size="sm" onClick={() => mark.mutate('applied')} loading={mark.isPending}>Mark applied</Button>}
                <Button size="sm" variant="secondary" onClick={() => mutate.mutate({ action: 'delete', payload: null })} loading={mutate.isPending}>Unsave</Button>
              </>
            ) : (
              <Button size="sm" onClick={() => mutate.mutate({ action: 'post', payload: {} })} loading={mutate.isPending}>Save opportunity</Button>
            )}
            {opp.source_url && (
              <a href={opp.source_url} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 rounded-xl border border-white/10 px-3 text-[12.5px] font-medium text-white hover:bg-white/[0.06]">
                View source <ArrowUpRight className="size-3.5" aria-hidden />
              </a>
            )}
          </div>
        </div>
      )}
    </BottomSheet>
  );
}

export function SavedTab() {
  const token = useAuth((s) => s.token);
  const [focusId, setFocusId] = useState<number | null>(null);
  const list = useQuery({
    queryKey: ['opportunities-saved'],
    queryFn: () => api.get<MatchedOpportunity[]>('/api/v1/opportunities/saved', token),
  });
  if (list.isLoading) return <div className="grid gap-4 md:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>;
  if (list.isError) return <ErrorState onRetry={() => list.refetch()} />;
  const saved = list.data ?? [];
  if (saved.length === 0) {
    return <EmptyState title="Nothing saved" description="Bookmark opportunities from Discover to track applications here." />;
  }
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {saved.map((o) => <OpportunityCard key={o.id} opp={o} onOpen={() => setFocusId(o.id)} />)}
      </div>
      <OpportunityDetailSheet opportunityId={focusId} onClose={() => setFocusId(null)} />
    </div>
  );
}
