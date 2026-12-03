'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Star } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BottomSheet } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { useToast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { ClassItem, Tutor, TutorSession } from '@/lib/ecosystem-types';

export function TutorsTab() {
  const token = useAuth((s) => s.token);
  const [subject, setSubject] = useState<string | undefined>(undefined);
  const [focusId, setFocusId] = useState<number | null>(null);
  const list = useQuery({
    queryKey: ['tutors'],
    queryFn: () => api.get<Tutor[]>('/api/v1/tutors', token),
  });
  const sessions = useQuery({
    queryKey: ['tutor-sessions'],
    queryFn: () => api.get<TutorSession[]>('/api/v1/tutors/sessions/mine', token),
  });
  const subjects = Array.from(new Set((list.data ?? []).flatMap((t) => t.subjects))).sort();
  const visible = (list.data ?? []).filter((t) => !subject || t.subjects.includes(subject));

  return (
    <div className="flex flex-col gap-4">
      {subjects.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-[#9AA3B2]">Filter by subject:</span>
          {subjects.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={subject === s}
              onClick={() => setSubject((v) => (v === s ? undefined : s))}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium ${subject === s ? 'border-[rgba(109,93,251,0.5)] bg-[rgba(109,93,251,0.18)] text-white' : 'border-white/10 text-[#9AA3B2] hover:text-white'}`}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {list.isLoading && <SkeletonCard />}
      {list.isError && <ErrorState onRetry={() => list.refetch()} />}
      {list.data && visible.length === 0 && (
        <p className="text-[13px] text-[#79839A]">No tutors for this subject yet{subject ? ` — clear the “${subject}” filter` : ''}.</p>
      )}
      {list.data && (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((t) => (
            <Card key={t.id}>
              <div className="flex items-center gap-2 text-xs text-[#FFC878]">
                <Star className="size-3.5" aria-hidden /> {t.rating} · {t.total_sessions} sessions
                {t.hourly_rate != null && <span className="text-[#79839A]">· ${t.hourly_rate}/h</span>}
              </div>
              <CardTitle className="mt-1.5">{t.name}</CardTitle>
              <CardDescription>{t.headline}</CardDescription>
              {t.match_note && <p className="mt-2 text-xs text-[#7FE3FF]">{t.match_note}</p>}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {t.subjects.map((s) => <Badge key={s} tone="neutral">{s}</Badge>)}
              </div>
              <Button size="sm" variant="secondary" onClick={() => setFocusId(t.id)} className="mt-3">View profile</Button>
            </Card>
          ))}
        </div>
      )}
      <TutorProfileSheet tutorId={focusId} onClose={() => setFocusId(null)} />
      {sessions.data && sessions.data.length > 0 && (
        <Card>
          <CardHeader><div><CardTitle>Your sessions</CardTitle><CardDescription>Requested and upcoming</CardDescription></div></CardHeader>
          <ul className="flex flex-col gap-2">
            {sessions.data.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-[13px]">
                <span className="flex-1 text-white">{s.subject} · {s.tutor_name}</span>
                <span className="text-xs text-[#79839A]">{new Date(s.scheduled_at).toLocaleString()}</span>
                <Badge tone={s.status === 'cancelled' ? 'neutral' : 'brand'}>{s.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function TutorProfileSheet({ tutorId, onClose }: { tutorId: number | null; onClose: () => void }) {
  const token = useAuth((s) => s.token);
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [subject, setSubject] = useState<string | undefined>(undefined);
  const [when, setWhen] = useState('');
  const [note, setNote] = useState('');

  const detail = useQuery({
    queryKey: ['tutor', tutorId],
    queryFn: () => api.get<Tutor>(`/api/v1/tutors/${tutorId}`, token),
    enabled: tutorId !== null,
  });
  const request = useMutation({
    mutationFn: () =>
      api.post(`/api/v1/tutors/${tutorId}/request`, { subject, scheduled_at: new Date(when).toISOString(), duration_minutes: 60, note: note || null }, token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tutor-sessions'] });
      notify({ title: 'Session requested', description: 'The tutor confirms — you will be notified.', tone: 'success' });
      onClose();
    },
    onError: (e) => notify({ title: 'Request failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });

  const tutor = detail.data;
  return (
    <BottomSheet open={tutorId !== null} onOpenChange={(v) => { if (!v) onClose(); }} title={tutor?.name ?? 'Tutor'}>
      {detail.isLoading && <p className="text-sm text-[#9AA3B2]">Loading…</p>}
      {detail.isError && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-[#9AA3B2]">Couldn’t load this tutor.</p>
          <Button size="sm" variant="secondary" onClick={() => detail.refetch()}>Try again</Button>
        </div>
      )}
      {tutor && (
        <div>
          <p className="text-sm text-[#9AA3B2]">{tutor.headline}</p>
          {tutor.bio && <p className="mt-2 text-[13.5px] leading-6 text-white">{tutor.bio}</p>}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tutor.subjects.map((s) => <Badge key={s} tone="neutral">{s}</Badge>)}
          </div>
          <p className="mt-2 text-xs text-[#79839A]">Available: {tutor.availability.join(', ') || '—'}</p>
          <div className="mt-4 grid gap-3 border-t border-white/[0.06] pt-4">
            <Select label="Subject" value={subject} onValueChange={setSubject} placeholder="Choose a subject…" options={tutor.subjects.map((s) => ({ value: s, label: s }))} />
            <Input label="Preferred time" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            <Input label="Note (optional)" placeholder="What do you want to cover?" value={note} onChange={(e) => setNote(e.target.value)} />
            <Button size="sm" loading={request.isPending} disabled={!subject || !when} onClick={() => request.mutate()}>
              Request session
            </Button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}

export function ClassesTab() {
  const token = useAuth((s) => s.token);
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const list = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.get<ClassItem[]>('/api/v1/classes', token),
  });
  const enroll = useMutation({
    mutationFn: (id: number) => api.post<{ status: string }>(`/api/v1/classes/${id}/enroll`, {}, token),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['classes'] });
      notify({ title: data.status === 'enrolled' ? 'Enrolled' : 'Waitlisted', description: 'Schedule details are on the class card.', tone: 'success' });
    },
    onError: (e) => notify({ title: 'Enrollment failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });

  if (list.isLoading) return <SkeletonCard />;
  if (list.isError) return <ErrorState onRetry={() => list.refetch()} />;
  const classes = list.data ?? [];
  if (classes.length === 0) return <EmptyState title="No open classes" description="New cohorts appear here." />;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {classes.map((c) => (
        <Card key={c.id}>
          <div className="flex items-center gap-2">
            <Badge tone={c.enrollment_status === 'enrolled' ? 'success' : c.enrollment_status === 'waitlisted' ? 'warning' : 'neutral'}>
              {c.enrollment_status ?? (c.spots_left === 0 ? 'full' : `${c.spots_left} spots`)}
            </Badge>
            <span className="text-xs text-[#79839A]">{c.subject} · {c.level}</span>
          </div>
          <CardTitle className="mt-1.5">{c.title}</CardTitle>
          <CardDescription>{c.description}</CardDescription>
          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-white">
            <CalendarDays className="size-3.5 text-[#9AA3B2]" aria-hidden />
            {(c.schedule.days ?? []).join(' & ')}{c.schedule.time ? ` · ${c.schedule.time}` : ''} · starts {new Date(c.starts_at).toLocaleDateString()}
          </p>
          {c.tutor_name && <p className="mt-1 text-xs text-[#79839A]">Led by {c.tutor_name}</p>}
          {!c.enrollment_status && (
            <Button size="sm" variant="secondary" loading={enroll.isPending} onClick={() => enroll.mutate(c.id)} className="mt-3">
              {c.spots_left === 0 ? 'Join waitlist' : 'Enroll'}
            </Button>
          )}
        </Card>
      ))}
    </div>
  );
}
