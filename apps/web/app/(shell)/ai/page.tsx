'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Eraser, Send, Sparkles } from 'lucide-react';
import { SectionHeader } from '@/components/shell/section-header';
import { PageEnter } from '@/components/motion/entrance';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { AssistResult } from '@/lib/study-types';
import type { TwinAggregate } from '@/lib/twin-types';

interface Message {
  id: number;
  role: 'user' | 'assistant';
  title: string;
  body?: string;
  bullets?: string[];
}

let nextId = 1;

const QUICK_ACTIONS = [
  { label: 'Explain today', match: ['today', 'plan', 'do'], action: 'explain_plan' },
  { label: 'Explain progress', match: ['progress', 'doing', 'am i'], action: 'explain_progress' },
  { label: 'Suggest adjustments', match: ['adjust', 'suggest', 'improve', 'stuck'], action: 'suggest_adjustments' },
  { label: 'Compress my day', match: ['short', 'less time', 'compress', 'busy'], action: 'shorten_plan' },
] as const;

function routeQuestion(text: string): (typeof QUICK_ACTIONS)[number] | null {
  const lower = text.toLowerCase();
  return QUICK_ACTIONS.find((a) => a.match.some((m) => lower.includes(m))) ?? null;
}

export default function AIPage() {
  const token = useAuth((s) => s.token);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: 'assistant',
      title: 'Grounded in your Twin — ask about today, progress, or adjustments.',
      body: 'I answer from your actual plan, roadmap and evidence. Try a suggestion below, or type in your own words.',
    },
  ]);
  const [draft, setDraft] = useState('');

  const twin = useQuery({
    queryKey: ['twin'],
    queryFn: () => api.get<TwinAggregate>('/api/v1/twin', token),
    retry: (count, err) => (err instanceof ApiError && err.status === 404 ? false : count < 1),
  });

  const ask = useMutation({
    mutationFn: ({ action, minutes }: { action: string; minutes?: number }) =>
      api.post<AssistResult>('/api/v1/study/assist', { action, ...(minutes ? { minutes } : {}) }, token),
    onSuccess: (res, vars) => {
      push('assistant', res.title, res.body, res.bullets);
      void vars;
    },
    onError: (e) =>
      push('assistant', 'That did not work', e instanceof ApiError ? e.message : 'Try again in a moment.'),
  });

  function push(role: Message['role'], title: string, body?: string, bullets?: string[]) {
    setMessages((prev) => [...prev.slice(-19), { id: nextId++, role, title, body, bullets }]);
  }

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || ask.isPending) return;
    push('user', trimmed);
    setDraft('');
    const routed = routeQuestion(trimmed);
    if (routed) {
      ask.mutate(routed.action === 'shorten_plan' ? { action: 'shorten_plan', minutes: 45 } : { action: routed.action });
    } else {
      push(
        'assistant',
        'I work from your state, not open chat',
        'I can explain today, explain progress, suggest adjustments, or compress your day into fewer minutes. Pick a suggestion — each answer cites the plan or evidence behind it.',
      );
    }
  }

  const goal = twin.data?.goal;
  const pace = twin.data?.twin.pace;

  return (
    <div>
      <SectionHeader
        eyebrow="Intelligence layer"
        title="AI workspace"
        description="Deterministic assistance grounded in your plan, roadmap and Twin — every answer cites its source. Open-ended chat arrives with a model provider."
      />
      <PageEnter>
        <div className="grid gap-4 xl:grid-cols-5">
          <Card className="flex min-h-[480px] flex-col xl:col-span-3">
            <div className="mb-4 flex items-center justify-between gap-2">
              <Badge tone="brand"><Sparkles className="size-3" aria-hidden /> grounded session</Badge>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setMessages((prev) => prev.slice(0, 1))}
              >
                <Eraser aria-hidden /> Clear
              </Button>
            </div>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto" role="log" aria-label="Assistant conversation" aria-live="polite">
              {messages.map((m) =>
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
                  <div className="rounded-2xl rounded-tl-md border border-white/[0.07] bg-white/[0.04] px-4 py-3 text-[13px] text-[#5F6879]">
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
                className="h-11 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm text-white placeholder:text-[#5F6879] focus:border-[rgba(109,93,251,0.65)] focus:outline-none"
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
              {twin.isLoading && <p className="text-[13px] text-[#5F6879]">Loading Twin…</p>}
              {twin.data && (
                <div className="flex flex-col gap-3">
                  <div>
                    <p className="text-[13px] font-medium text-white">{goal ? `Becoming ${goal.target_role}` : 'No goal set'}</p>
                    <p className="text-xs text-[#5F6879]">{twin.data.twin.weekly_capacity_hours}h/week capacity</p>
                  </div>
                  {pace && (
                    <div>
                      <Progress value={Math.min(100, (twin.data.twin.weekly_capacity_hours / Math.max(pace.required_weekly_hours, 0.1)) * 100)} ariaLabel="Capacity versus required pace" />
                      <p className="mt-1 text-xs text-[#5F6879]">Pace: {pace.verdict.replace('_', ' ')}</p>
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
                <li>· Answers come from /study/assist — the same validated layer as the UI.</li>
                <li>· Shortening proposes first; nothing reschedules silently.</li>
                <li>· Free-form chat needs a model provider — that is a later phase.</li>
              </ul>
            </Card>
          </div>
        </div>
      </PageEnter>
    </div>
  );
}
