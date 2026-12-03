'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { MatchedOpportunity } from '@/lib/ecosystem-types';

export function HomeMatches() {
  const token = useAuth((s) => s.token);
  const top = useQuery({
    queryKey: ['opportunities-top'],
    queryFn: () => api.get<MatchedOpportunity[]>('/api/v1/opportunities', token),
    staleTime: 60_000,
  });
  const best = (top.data ?? []).filter((o) => o.eligible).slice(0, 2);

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Relevant opportunities</CardTitle>
          <CardDescription>Matched against your Twin state</CardDescription>
        </div>
        <Link href="/opportunities" className="inline-flex items-center gap-1 text-[13px] font-medium text-[#B9B0FF] hover:text-white">
          All <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </CardHeader>
      {top.isLoading && <p className="text-[13px] text-[#79839A]">Scoring the catalog…</p>}
      {top.isError && (
        <p className="text-[13px] text-[#79839A]">
          Couldn’t load matches.{' '}
          <button type="button" onClick={() => top.refetch()} className="font-medium text-[#B9B0FF] hover:text-white">Try again</button>
        </p>
      )}
      {!top.isLoading && !top.isError && best.length === 0 && (
        <p className="text-[13px] text-[#79839A]">No eligible matches right now — check Discover.</p>
      )}
      <ul className="flex flex-col gap-2.5">
        {best.map((o) => (
          <li key={o.id} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <span className="text-lg font-bold tabular-nums tracking-tight text-white">{o.relevance}<span className="text-xs text-[#79839A]">%</span></span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-white">{o.title}</p>
              <p className="truncate text-xs text-[#79839A]">{o.organization} · {o.type}</p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
