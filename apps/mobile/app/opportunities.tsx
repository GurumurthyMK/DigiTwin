import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, BookmarkCheck, MapPin } from 'lucide-react-native';
import { Screen } from '@/components/shell/screen';
import { BackHeader } from '@/components/shell/back-header';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { BottomSheet } from '@/components/ui/modal';
import { SkeletonCard } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { SegmentedControl } from '@/components/ui/tabs';
import { Enter } from '@/components/motion/entrance';
import { useToast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { ClassItem, MatchedOpportunity, Tutor, TutorSession } from '@/lib/ecosystem-types';
import { spacing, type ThemeColors } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

type Tab = 'discover' | 'saved' | 'tutors' | 'classes';

function useStyles() {
  const c = useColors();
  return { c, styles: useMemo(() => getStyles(c), [c]) };
}

export default function Opportunities() {
  const { styles } = useStyles();
  const [tab, setTab] = useState<Tab>('discover');
  return (
    <Screen>
      <BackHeader title="Opportunities" />
      <Text style={styles.eyebrow}>Matched to your Twin</Text>
      <Text style={styles.title}>Ecosystem</Text>
      <Text style={styles.desc}>Scored against your skills with reasons — never an opaque number.</Text>
      <SegmentedControl
        label="Ecosystem section"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'discover', label: 'Discover' },
          { value: 'saved', label: 'Saved' },
          { value: 'tutors', label: 'Tutors' },
          { value: 'classes', label: 'Classes' },
        ]}
      />
      <View style={styles.body}>
        {tab === 'discover' && <Discover />}
        {tab === 'saved' && <Saved />}
        {tab === 'tutors' && <Tutors />}
        {tab === 'classes' && <Classes />}
      </View>
    </Screen>
  );
}

function useOppQuery(key: string[], path: string) {
  const token = useAuth((s) => s.token);
  return useQuery({ queryKey: key, queryFn: () => api.get<MatchedOpportunity[]>(path, token) });
}

function Discover() {
  const { styles } = useStyles();
  const [type, setType] = useState('all');
  const [focusId, setFocusId] = useState<number | null>(null);
  const list = useOppQuery(
    ['opportunities', type],
    `/api/v1/opportunities${type === 'all' ? '' : `?type=${type}`}`,
  );
  if (list.isLoading) return <SkeletonCard />;
  if (list.isError || !list.data) return <ErrorState onRetry={() => list.refetch()} />;
  return (
    <View style={styles.list}>
      <View style={styles.filters}>
        {['all', 'internship', 'job', 'competition', 'scholarship', 'event'].map((t) => (
          <Pressable
            key={t}
            accessibilityRole="button"
            accessibilityLabel={`Filter ${t}`}
            accessibilityState={{ selected: type === t }}
            onPress={() => setType(t)}
            style={[styles.chip, type === t && styles.chipActive]}
          >
            <Text style={[styles.chipText, type === t && styles.chipTextActive]}>{t}</Text>
          </Pressable>
        ))}
      </View>
      {list.data.length === 0 && <EmptyState title="No matches" description="Nothing fits these filters right now." />}
      {list.data.map((o, i) => (
        <Enter key={o.id} delay={Math.min(i, 4) * 50}>
          <OpportunityCard opp={o} onOpen={() => setFocusId(o.id)} />
        </Enter>
      ))}
      <OpportunitySheet opportunityId={focusId} onClose={() => setFocusId(null)} />
    </View>
  );
}

function Saved() {
  const { styles } = useStyles();
  const [focusId, setFocusId] = useState<number | null>(null);
  const list = useOppQuery(['opportunities-saved'], '/api/v1/opportunities/saved');
  if (list.isLoading) return <SkeletonCard />;
  if (list.isError || !list.data) return <ErrorState onRetry={() => list.refetch()} />;
  if (list.data.length === 0) {
    return <EmptyState title="Nothing saved" description="Bookmark opportunities from Discover to track them here." />;
  }
  return (
    <View style={styles.list}>
      {list.data.map((o) => <OpportunityCard key={o.id} opp={o} onOpen={() => setFocusId(o.id)} />)}
      <OpportunitySheet opportunityId={focusId} onClose={() => setFocusId(null)} />
    </View>
  );
}

function OpportunityCard({ opp, onOpen }: { opp: MatchedOpportunity; onOpen: () => void }) {
  const { c, styles } = useStyles();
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
    <Card>
      <View style={styles.cardHead}>
        <Text style={styles.match}>{opp.relevance}<Text style={styles.matchSuffix}>% match</Text></Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={opp.saved ? `Unsave ${opp.title}` : `Save ${opp.title}`}
          onPress={() => save.mutate()}
          hitSlop={8}
        >
          {opp.saved ? <BookmarkCheck size={17} color={c.brand} /> : <Bookmark size={17} color={c.muted} />}
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Open ${opp.title}`} onPress={onOpen}>
        <CardTitle>{opp.title}</CardTitle>
      </Pressable>
      <CardDescription>{opp.organization} · {opp.type}</CardDescription>
      <View style={styles.locRow}>
        <MapPin size={11} color={c.faint} />
        <Text style={styles.loc}>{opp.remote ? 'Remote' : opp.location}{opp.deadline ? ` · due ${opp.deadline}` : ''}</Text>
      </View>
      {!opp.eligible && opp.ineligible_reason ? <Text style={styles.ineligible}>{opp.ineligible_reason}</Text> : null}
      {opp.because[0] ? <Text style={styles.why} numberOfLines={1}><Text style={styles.strong}>Why: </Text>{opp.because[0]}</Text> : null}
      {opp.gaps[0] ? <Text style={styles.gapText} numberOfLines={1}><Text style={styles.strong}>Gap: </Text>{opp.gaps[0]}</Text> : null}
    </Card>
  );
}

function OpportunitySheet({ opportunityId, onClose }: { opportunityId: number | null; onClose: () => void }) {
  const { styles } = useStyles();
  const token = useAuth((s) => s.token);
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const detail = useQuery({
    queryKey: ['opportunity', opportunityId],
    queryFn: () => api.get<MatchedOpportunity>(`/api/v1/opportunities/${opportunityId}`, token),
    enabled: opportunityId !== null,
  });
  const mutate = useMutation({
    mutationFn: (action: 'save' | 'unsave' | 'applied') =>
      action === 'unsave'
        ? api.delete(`/api/v1/opportunities/${opportunityId}/save`, token)
        : action === 'applied'
          ? api.patch(`/api/v1/opportunities/${opportunityId}/save`, { status: 'applied' }, token)
          : api.post(`/api/v1/opportunities/${opportunityId}/save`, {}, token),
    onSuccess: (_, action) => {
      void queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      void queryClient.invalidateQueries({ queryKey: ['opportunities-saved'] });
      void queryClient.invalidateQueries({ queryKey: ['opportunity', opportunityId] });
      if (action === 'applied') notify({ title: 'Marked as applied', description: 'Good luck.', tone: 'success' });
    },
    onError: (e) => notify({ title: 'Update failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  if (opportunityId === null) return null;
  const opp = detail.data;
  const close = () => onClose();
  return (
    <BottomSheet title={opp?.title ?? 'Opportunity'} onClose={close}>
      {detail.isLoading && <Text style={styles.loc}>Loading…</Text>}
      {detail.isError && (
        <Text style={styles.loc}>
          Couldn’t load this opportunity.{' '}
          <Text style={styles.retry} onPress={() => detail.refetch()}>Try again</Text>
        </Text>
      )}
      {opp && (
          <View style={styles.sheet}>
            <View style={styles.badgeRow}>
              <Badge tone={opp.eligible ? 'success' : 'warning'} label={`${opp.relevance}% match`} />
              <Badge tone="neutral" label={opp.type} />
              {opp.expired && <Badge tone="danger" label="expired" />}
            </View>
            <Text style={styles.sheetOrg}>{opp.organization} · {opp.remote ? 'Remote' : opp.location}</Text>
            {opp.description ? <Text style={styles.sheetDesc}>{opp.description}</Text> : null}
            <Text style={styles.fieldLabel}>Because</Text>
            {opp.because.map((b, i) => <Text key={i} style={styles.bullet}>· {b}</Text>)}
            <Text style={styles.fieldLabel}>Gaps to close</Text>
            {opp.gaps.length === 0
              ? <Text style={styles.bullet}>None — you cover the stated bar.</Text>
              : opp.gaps.map((g, i) => <Text key={i} style={styles.bullet}>· {g}</Text>)}
            <Text style={styles.fineprint}>Relevance is weighted skill overlap plus small disclosed bonuses — capped at 99.</Text>
            <View style={styles.cta}>
              {opp.saved
                ? <>
                    {opp.saved_status !== 'applied' && <Button title="Mark applied" size="sm" loading={mutate.isPending} onPress={() => mutate.mutate('applied')} />}
                    <Button title="Unsave" size="sm" variant="secondary" loading={mutate.isPending} onPress={() => mutate.mutate('unsave')} />
                  </>
                : <Button title="Save opportunity" size="sm" loading={mutate.isPending} onPress={() => mutate.mutate('save')} />}
            </View>
          </View>
        )}
    </BottomSheet>
  );
}

function Tutors() {
  const { styles } = useStyles();
  const token = useAuth((s) => s.token);
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [focusId, setFocusId] = useState<number | null>(null);
  const list = useQuery({
    queryKey: ['tutors'],
    queryFn: () => api.get<Tutor[]>('/api/v1/tutors', token),
  });
  const sessions = useQuery({
    queryKey: ['tutor-sessions'],
    queryFn: () => api.get<TutorSession[]>('/api/v1/tutors/sessions/mine', token),
  });
  if (list.isLoading) return <SkeletonCard />;
  if (list.isError || !list.data) return <ErrorState onRetry={() => list.refetch()} />;
  return (
    <View style={styles.list}>
      {list.data.map((t) => (
        <Card key={t.id}>
          <Text style={styles.rating}>★ {t.rating} · {t.total_sessions} sessions{t.hourly_rate != null ? ` · $${t.hourly_rate}/h` : ''}</Text>
          <CardTitle>{t.name}</CardTitle>
          <CardDescription>{t.headline}</CardDescription>
          {t.match_note ? <Text style={styles.matchNote}>{t.match_note}</Text> : null}
          <View style={styles.cta}>
            <Button title="View profile" size="sm" variant="secondary" onPress={() => setFocusId(t.id)} />
          </View>
        </Card>
      ))}
      {focusId !== null && <TutorSheet tutorId={focusId} onClose={() => { setFocusId(null); void queryClient.invalidateQueries({ queryKey: ['tutor-sessions'] }); }} notify={notify} />}
      {sessions.data && sessions.data.length > 0 && (
        <Card>
          <CardTitle>Your sessions</CardTitle>
          {sessions.data.map((s) => (
            <Text key={s.id} style={styles.bullet}>{s.subject} · {s.tutor_name} · {s.status}</Text>
          ))}
        </Card>
      )}
    </View>
  );
}

function TutorSheet({ tutorId, onClose, notify }: { tutorId: number; onClose: () => void; notify: (t: { title: string; description?: string; tone: 'success' | 'info' | 'warning' | 'danger' }) => void }) {
  const { styles } = useStyles();
  const token = useAuth((s) => s.token);
  const [subject, setSubject] = useState<string | undefined>(undefined);
  const [days, setDays] = useState('3');
  const detail = useQuery({
    queryKey: ['tutor', tutorId],
    queryFn: () => api.get<Tutor>(`/api/v1/tutors/${tutorId}`, token),
  });
  const request = useMutation({
    mutationFn: () => {
      const at = new Date();
      at.setDate(at.getDate() + Math.max(1, Number(days) || 3));
      at.setHours(19, 0, 0, 0);
      return api.post(`/api/v1/tutors/${tutorId}/request`, { subject, scheduled_at: at.toISOString(), duration_minutes: 60 }, token);
    },
    onSuccess: () => {
      notify({ title: 'Session requested', description: 'The tutor confirms — you will be notified.', tone: 'success' });
      onClose();
    },
    onError: (e) => notify({ title: 'Request failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  const tutor = detail.data;
  return (
    <BottomSheet title={tutor?.name ?? 'Tutor'} onClose={onClose}>
      {detail.isLoading && <Text style={styles.loc}>Loading…</Text>}
      {detail.isError && (
        <Text style={styles.loc}>
          Couldn’t load this tutor.{' '}
          <Text style={styles.retry} onPress={() => detail.refetch()}>Try again</Text>
        </Text>
      )}
      {tutor && (
        <View style={styles.sheet}>
          <Text style={styles.sheetOrg}>{tutor.headline}</Text>
          {tutor.bio ? <Text style={styles.sheetDesc}>{tutor.bio}</Text> : null}
          <Text style={styles.fieldLabel}>Subject</Text>
          <Select label="Subject" value={subject} onValueChange={setSubject} placeholder="Choose…" options={tutor.subjects.map((s) => ({ value: s, label: s }))} />
          <Input label="Days from now" keyboardType="number-pad" value={days} onChangeText={setDays} />
          <Button title="Request session (7pm)" size="sm" loading={request.isPending} onPress={() => { if (subject) request.mutate(); else notify({ title: 'Pick a subject first', tone: 'warning' }); }} />
        </View>
      )}
    </BottomSheet>
  );
}

function Classes() {
  const { styles } = useStyles();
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
      notify({ title: data.status === 'enrolled' ? 'Enrolled' : 'Waitlisted', tone: 'success' });
    },
    onError: (e) => notify({ title: 'Enrollment failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });
  if (list.isLoading) return <SkeletonCard />;
  if (list.isError || !list.data) return <ErrorState onRetry={() => list.refetch()} />;
  if (list.data.length === 0) return <EmptyState title="No open classes" description="New cohorts appear here." />;
  return (
    <View style={styles.list}>
      {list.data.map((c) => (
        <Card key={c.id}>
          <Badge tone={c.enrollment_status === 'enrolled' ? 'success' : c.enrollment_status === 'waitlisted' ? 'warning' : 'neutral'} label={c.enrollment_status ?? (c.spots_left === 0 ? 'full' : `${c.spots_left} spots`)} />
          <CardTitle>{c.title}</CardTitle>
          <CardDescription>{c.description}</CardDescription>
          <Text style={styles.sheetOrg}>{(c.schedule.days ?? []).join(' & ')}{c.schedule.time ? ` · ${c.schedule.time}` : ''} · starts {c.starts_at.slice(0, 10)}</Text>
          {c.tutor_name ? <Text style={styles.loc}>Led by {c.tutor_name}</Text> : null}
          {!c.enrollment_status && (
            <View style={styles.cta}>
              <Button title={c.spots_left === 0 ? 'Join waitlist' : 'Enroll'} size="sm" variant="secondary" loading={enroll.isPending} onPress={() => enroll.mutate(c.id)} />
            </View>
          )}
        </Card>
      ))}
    </View>
  );
}

const getStyles = (c: ThemeColors) => StyleSheet.create({
  eyebrow: { color: c.accent, fontSize: 11.5, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 },
  title: { color: c.ink, fontSize: 24, fontWeight: '700', marginTop: 6 },
  desc: { color: c.muted, fontSize: 13.5, marginTop: 6, marginBottom: spacing.lg },
  body: { marginTop: spacing.lg },
  list: { gap: spacing.md },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: c.borderDefault, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: c.wash },
  chipActive: { borderColor: c.brand, backgroundColor: c.brandMuted },
  chipText: { color: c.muted, fontSize: 12, textTransform: 'capitalize' },
  chipTextActive: { color: c.brandText },
  retry: { color: c.brandText, fontWeight: '600' },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  match: { color: c.ink, fontSize: 20, fontWeight: '700' },
  matchSuffix: { color: c.faint, fontSize: 11, fontWeight: '400' },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  loc: { color: c.faint, fontSize: 12 },
  ineligible: { color: c.warning, fontSize: 12, backgroundColor: c.warningMuted, borderRadius: 8, padding: 8, marginTop: 8, overflow: 'hidden' },
  why: { color: c.muted, fontSize: 12, marginTop: 6 },
  gapText: { color: c.faint, fontSize: 12, marginTop: 2 },
  strong: { color: c.ink, fontWeight: '600' },
  badgeRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  sheet: { gap: 8 },
  sheetOrg: { color: c.muted, fontSize: 13, marginTop: 6 },
  sheetDesc: { color: c.ink, fontSize: 13.5, lineHeight: 20, marginTop: 6 },
  fieldLabel: { color: c.muted, fontSize: 12.5, fontWeight: '500', marginTop: 8 },
  bullet: { color: c.muted, fontSize: 13, lineHeight: 20 },
  fineprint: { color: c.faint, fontSize: 11.5, lineHeight: 17, marginTop: 4 },
  cta: { flexDirection: 'row', gap: 8, marginTop: spacing.md },
  rating: { color: c.warning, fontSize: 12 },
  matchNote: { color: c.accentText, fontSize: 12, marginTop: 4 },
});
