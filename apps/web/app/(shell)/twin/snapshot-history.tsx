'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';

interface Snapshot {
  id: number;
  reason: string;
  created_at: string;
}

export function SnapshotHistory() {
  const token = useAuth((s) => s.token);
  const [open, setOpen] = useState(false);
  const query = useQuery({
    queryKey: ['twin-snapshots'],
    queryFn: () => api.get<Snapshot[]>('/api/v1/twin/snapshots', token),
    enabled: open && !!token,
  });

  if (!open) {
    return (
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        <History aria-hidden /> View snapshot history
      </Button>
    );
  }

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Hide history</Button>
      {query.isLoading && <p className="mt-2 text-[13px] text-[#79839A]">Loading snapshots…</p>}
      {query.data && (
        <ol className="mt-2 flex flex-col gap-2">
          {query.data.map((s) => (
            <li key={s.id} className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[13px]">
              <span className="font-medium text-white">#{s.id}</span>{' '}
              <span className="text-[#9AA3B2]">{s.reason} · {new Date(s.created_at).toLocaleString()}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
