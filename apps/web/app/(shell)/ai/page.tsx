'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eraser, Send, Sparkles } from 'lucide-react';
import { SectionHeader } from '@/components/shell/section-header';
import { PageEnter } from '@/components/motion/entrance';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { AssistResult } from '@/lib/study-types';
import type { TwinAggregate } from '@/lib/twin-types';

interface ApiMessage {
  id: number;
  role: 'user' | 'assistant';
  title: string;
  body: string | null;
  bullets: string[];
  action: string | null;
}

interface Conversation {
  id: number;
  messages: ApiMessage[];
}

const QUICK_ACTIONS = [
  { label: 'Explain today', match: ['today', 'plan', 'do'], action: 'explain_plan' },
  { label: 'What should I focus on?', match: ['focus', 'next', 'priority'], action: 'focus_now' },
  { label: 'Explain progress', match: ['progress', 'doing', 'am i'], action: 'explain_progress' },
  { label: 'Suggest adjustments', match: ['adjust', 'suggest', 'improve', 'stuck'], action: 'suggest_adjustments' },
  { label: 'Compress my day', match: ['short', 'less time', 'compress', 'busy'], action: 'shorten_plan' },
] as const;

function routeQuestion(text: string): (typeof QUICK_ACTIONS)[number] | null {
  const lower = text.toLowerCase();
  return QUICK_ACTIONS.find((a) => a.match.some((m) => lower.includes(m))) ?? null;
}

const GREETING: ApiMessage = {
  id: 0,
  role: 'assistant',
  title: 'Grounded in your Twin — ask about today, progress, or adjustments.',
  body: 'I answer from your actual plan, roadmap and evidence. Conversations persist here so you can pick up where you left off.',
  bullets: [],
  action: null,
};

export default function AIPage() {
  const token = useAuth((s) => s.token);
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  // Ungrounded input stays local and explicit — never persisted as fact.
  const [extras, setExtras] = useState<ApiMessage[]>([]);

  const twin = useQuery({
    queryKey: ['twin'],
    queryFn: () => api.get<TwinAggregate>('/api/v1/twin', token),
    retry: (count, err) => (err instanceof ApiError && err.status === 404 ? false : count < 1),
  });

  // Resume the latest home-context conversation, or start one.
  const bootstrap = useQuery({
    queryKey: ['ai-bootstrap'],
    queryFn: async () => {
      const list = await api.get<{ id: number }[]>('/api/v1/ai/conversations', token);
      if (list.length > 0) {
        const full = await api.get<Conversation>(`/api/v1/ai/conversations/${list[0].id}`, token);
        setConversationId(full.id);
        return full;
      }
      const created = await api.post<Conversation>('/api/v1/ai/conversations', { context: 'home', title: 'Workspace session' }, token);
      setConversationId(created.id);
      return { ...created, messages: [] };
    },
  });

  const ask = useMutation({
    mutationFn: async ({ action, minutes }: { action: string; minutes?: number }) => {
      let cid = conversationId;
      if (cid === null) {
        const created = await api.post<Conversation>('/api/v1/ai/conversations', { context: 'home', title: 'Workspace session' }, token);
        cid = created.id;
        setConversationId(cid);
      }
      return api.post<AssistResult & { id?: number }>(
        `/api/v1/ai/conversations/${cid}/messages`,
        { action, ...(minutes ? { minutes } : {}) },
        token,
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ai-bootstrap'] });
      if (conversationId !== null) {
        void queryClient.invalidateQueries({ queryKey: ['ai-conversation', conversationId] });
      }
    },
  });

  const live = useQuery({
    queryKey: ['ai-conversation', conversationId],
    queryFn: () => api.get<Conversation>(`/api/v1/ai/conversations/${conversationId}`, token),
    enabled: conversationId !== null && !ask.isPending,
  });

  const messages: ApiMessage[] = live.data?.messages ?? bootstrap.data?.messages ?? [];
  const shown = [...(messages.length > 0 ? messages : [GREETING]), ...extras];

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || ask.isPending) return;
    setDraft('');
    const routed = routeQuestion(trimmed);
    if (routed) {
      ask.mutate(routed.action === 'shorten_plan' ? { action: 'shorten_plan', minutes: 45 } : { action: routed.action });
    } else {
      const stamp = Date.now();
      setExtras((prev) => [
        ...prev.slice(-7),
        { id: stamp, role: 'user', title: trimmed, body: null, bullets: [], action: null },
        {
          id: stamp + 1,
          role: 'assistant',
          title: 'Open-ended chat is not enabled yet',
          body: 'Free-form questions need a model provider, and none is configured (AI_PROVIDER=disabled). I still answer grounded actions from your actual plan: explain today, explain progress, suggest adjustments, or compress your day — pick a suggestion above and each answer cites the state behind it.',
          bullets: [],
          action: null,
        },
      ]);
    }
  }

  function clearSession() {
    if (conversationId === null) return;
    setExtras([]);
    api.delete(`/api/v1/ai/conversations/${conversationId}`, token).then(() => {
      setConversationId(null);
      void queryClient.invalidateQueries({ queryKey: ['ai-bootstrap'] });
      void queryClient.invalidateQueries({ queryKey: ['ai-conversation'] });
    }).catch((e: unknown) => {
      notify({ title: 'Could not start a new session', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' });
    });
  }

  const goal = twin.data?.goal;
  const pace = twin.data?.twin.pace;

  return (
    <div>
      <SectionHeader
        eyebrow="Intelligence layer"
        title="AI workspace"
        description="Deterministic assistance grounded in your plan, roadmap and Twin — conversations persist. Open-ended chat arrives with a model provider."
      />
      <PageEnter>
        <div className="grid gap-4 xl:grid-cols-5">
          <Card className="flex min-h-[480px] flex-col xl:col-span-3">
            <div className="mb-4 flex items-center justify-between gap-2">
              <Badge tone="brand"><Sparkles className="size-3" aria-hidden /> grounded session</Badge>
              <Button size="sm" variant="ghost" onClick={clearSession}>
                <Eraser aria-hidden /> New session
              </Button>
            </div>
            {bootstrap.isLoading && <p className="text-[13px] text-[#79839A]">Opening session…</p>}
            {bootstrap.isError && (
              <p className="text-[13px] text-[#79839A]">
                Couldn’t open the session.{' '}
                <button type="button" onClick={() => bootstrap.refetch()} className="font-medium text-[#B9B0FF] hover:text-white">Try again</button>
              </p>
            )}
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto" role="log" aria-label="Assistant conversation" aria-live="polite">
              {shown.map((m) =>
                m.role === 'user' ? (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-[#6D5DFB] px-4 py-3 text-[13.5px] leading-6 text-white">
                      {m.title}
                    </div>
                  </div>
                ) : (
                  <div key={m.id} className="flex gap-3">
                    <Avatar name="DigiTwin AI" size="sm" />
                    <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-white/[0.07] bg-white/[0.04] px-4 py-3">
                      <p className="text-[13.5px] font-semibold text-white">{m.title}</p>
                      {m.body && <p className="mt-1 text-[13.5px] leading-6 text-[#9AA3B2]">{m.body}</p>}
                      {m.bullets && m.bullets.length > 0 && (
                        <ul className="mt-2 flex flex-col gap-1">
                          {m.bullets.map((b, i) => (
                            <li key={i} className="text-[13px] text-white">· {b}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                ),
              )}
              {ask.isPending && (
                <div className="flex gap-3" aria-label="Thinking">
                  <Avatar name="DigiTwin AI" size="sm" />
                  <div className="rounded-2xl rounded-tl-md border border-white/[0.07] bg-white/[0.04] px-4 py-3 text-[13px] text-[#79839A]">
                    Reading your state…
                  </div>
                </div>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2" aria-label="Suggested prompts">
              {QUICK_ACTIONS.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  onClick={() => send(a.label)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-[#9AA3B2] transition-colors hover:border-[rgba(109,93,251,0.4)] hover:text-white"
                >
                  <Sparkles className="size-3" aria-hidden /> {a.label}
                </button>
              ))}
            </div>
            <form
              className="mt-3 flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                send(draft);
              }}
            >
              <label htmlFor="ai-input" className="sr-only">Ask about today, progress, or adjustments</label>
              <input
                id="ai-input"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ask about today, progress, or adjustments…"
                className="h-11 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm text-white placeholder:text-[#79839A] focus:border-[rgba(109,93,251,0.65)] focus:outline-none"
              />
              <button type="submit" aria-label="Send message" disabled={ask.isPending} className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#6D5DFB] text-white transition-colors hover:bg-[#7D6FFF] disabled:opacity-50">
                <Send className="size-4" aria-hidden />
              </button>
            </form>
          </Card>

          <div className="flex flex-col gap-4 xl:col-span-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Current context</CardTitle>
                  <CardDescription>What answers are grounded in</CardDescription>
                </div>
              </CardHeader>
              {twin.isLoading && <p className="text-[13px] text-[#79839A]">Loading Twin…</p>}
              {twin.isError && (
                <p className="text-[13px] text-[#79839A]">
                  Couldn’t load context.{' '}
                  <button type="button" onClick={() => twin.refetch()} className="font-medium text-[#B9B0FF] hover:text-white">Try again</button>
                </p>
              )}
              {twin.data && (
                <div className="flex flex-col gap-3">
                  <div>
                    <p className="text-[13px] font-medium text-white">{goal ? `Becoming ${goal.target_role}` : 'No goal set'}</p>
                    <p className="text-xs text-[#79839A]">{twin.data.twin.weekly_capacity_hours}h/week capacity</p>
                  </div>
                  {pace && (
                    <div>
                      <Progress value={Math.min(100, (twin.data.twin.weekly_capacity_hours / Math.max(pace.required_weekly_hours, 0.1)) * 100)} ariaLabel="Capacity versus required pace" />
                      <p className="mt-1 text-xs text-[#79839A]">
                        Pace: {pace.verdict.replace('_', ' ')} · {twin.data.twin.weekly_capacity_hours}h/wk available vs ~{pace.required_weekly_hours}h/wk needed
                      </p>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {twin.data.skills.slice(0, 4).map((s) => (
                      <Badge key={s.id} tone="neutral">{s.name} {s.confidence}%</Badge>
                    ))}
                  </div>
                </div>
              )}
            </Card>
            <Card>
              <CardTitle>How this works</CardTitle>
              <CardDescription>Honest boundaries</CardDescription>
              <ul className="mt-2 flex flex-col gap-1.5 text-[13px] leading-5 text-[#9AA3B2]">
                <li>· Answers come from validated assist actions — the same layer as the UI.</li>
                <li>· This session persists server-side; start a new one any time.</li>
                <li>· Free-form chat needs a model provider — set AI_PROVIDER, AI_BASE_URL, AI_MODEL and AI_API_KEY to enable it.</li>
              </ul>
            </Card>
          </div>
        </div>
      </PageEnter>
    </div>
  );
}
