/**
 * Focused tests for the offline seeded-demo mode.
 *
 * Covers: demo initialization, key state transitions (study completion,
 * roadmap toggles, opportunity save, notification reads, AI replies),
 * auth demo-session lifecycle, and the offline acceptance walkthrough
 * with the network layer forced to fail.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('expo-secure-store', () => {
  const mem = new Map<string, string>();
  return {
    getItemAsync: vi.fn(async (k: string) => (mem.has(k) ? mem.get(k)! : null)),
    setItemAsync: vi.fn(async (k: string, v: string) => {
      mem.set(k, v);
    }),
    deleteItemAsync: vi.fn(async (k: string) => {
      mem.delete(k);
    }),
    __mem: mem,
  };
});

import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { demoHandle } from '@/lib/demo/router';
import {
  bankersRound,
  buildDemoOpportunities,
  buildDemoPlan,
  buildDemoRoadmap,
  buildDemoTwin,
  isoDay,
  skillBand,
} from '@/lib/demo/seed';
import {
  demoAdaptationsNow,
  demoApplyAdaptations,
  demoAsk,
  demoCatchUp,
  demoConsistencyNow,
  demoEnrollClass,
  demoExplainPlan,
  demoExplainProgress,
  demoFocusNow,
  demoMarkAllNotificationsRead,
  demoMarkNotificationRead,
  demoMarkOpportunityApplied,
  demoSavedOpportunities,
  demoSaveOpportunity,
  demoShortenPlan,
  demoUnreadCount,
  demoUnsaveOpportunity,
  demoUpdateRoadmapTask,
  demoUpdateSession,
  isDemoSession,
  useDemoStore,
} from '@/lib/demo/store';

const today = () => isoDay(new Date());

beforeEach(() => {
  useDemoStore.getState().exit();
  useDemoStore.getState().enter();
  useAuth.setState({ token: null, user: null, mode: 'api', initialized: false, error: null });
});

describe('demo seed model (backend-rule fidelity)', () => {
  it('builds the twin from the onboarding seed with builder.py rules', () => {
    const twin = buildDemoTwin();
    expect(twin.twin.stage).toBe('seeded');
    expect(twin.twin.builder).toBe('heuristic-v1');
    expect(twin.twin.weekly_capacity_hours).toBe(18); // 5*2 + 2*4
    expect(twin.twin.pace.verdict).toBe('on_track');
    expect(twin.twin.pace.required_weekly_hours).toBeCloseTo(6.9, 1);
    expect(twin.goal?.target_role).toBe('AI Engineer');
    expect(twin.education?.university).toContain('Indian Institute of Technology');
    expect(twin.profile_completeness).toBe(1);
    expect(skillBand(72)).toBe('strong');
    expect(skillBand(54)).toBe('developing');
    expect(skillBand(31)).toBe('emerging');
    const bands = Object.fromEntries(twin.skills.map((s) => [s.name, s.band]));
    expect(bands).toEqual({ Python: 'strong', Mathematics: 'developing', 'Machine Learning': 'emerging', SQL: 'developing' });
    expect(twin.twin.development_areas.map((d) => d.skill)).toEqual(['Machine Learning', 'Mathematics', 'SQL']);
  });

  it("anchors the study week on Monday with today's sessions populated", () => {
    const plan = buildDemoPlan();
    expect(plan.days).toHaveLength(7);
    expect(plan.days[0].day <= today()).toBe(true);
    const todays = plan.days.flatMap((d) => d.sessions).filter((s) => s.scheduled_date === today());
    expect(todays.length).toBeGreaterThanOrEqual(3);
    expect(plan.missed_count).toBe(1);
  });

  it('scores opportunities with the matching.py port', () => {
    const opps = buildDemoOpportunities();
    const byTitle = Object.fromEntries(opps.map((o) => [o.title, o]));
    expect(byTitle['AI Build Weekend'].relevance).toBe(99);
    expect(byTitle['ML Intern'].relevance).toBe(62);
    expect(byTitle['Backend Intern'].relevance).toBe(68);
    expect(byTitle['Data Engineering Intern (closed)'].eligible).toBe(false);
    expect(byTitle['Data Engineering Intern (closed)'].relevance).toBe(0);
    expect(byTitle['Junior Data Analyst'].eligible).toBe(false); // year gate
    expect(bankersRound(62.5)).toBe(62); // Python round() fidelity
    // Sorted by relevance, top eligible first for Home.
    expect(opps[0].title).toBe('AI Build Weekend');
    expect(opps[0].eligible).toBe(true);
  });

  it('builds the template-v1 roadmap with zero initial progress', () => {
    const roadmap = buildDemoRoadmap();
    expect(roadmap.generator).toBe('template-v1');
    expect(roadmap.title).toContain('AI Engineer');
    expect(roadmap.phases).toHaveLength(4);
    expect(roadmap.progress).toBe(0);
    expect(roadmap.total_minutes).toBeGreaterThan(1000);
    const recs = demoAdaptationsNow();
    expect(recs.some((r) => r.id === 'reinforce:Machine Learning')).toBe(true);
  });
});

describe('demo state transitions', () => {
  it('completing a study session updates the plan and consistency', () => {
    const before = demoConsistencyNow();
    const target = useDemoStore
      .getState()
      .plan.days.flatMap((d) => d.sessions)
      .find((s) => s.scheduled_date === today() && s.derived_state === 'planned')!;
    const updated = demoUpdateSession(target.id, 'complete', { minutes_actual: 40 });
    const done = updated.days.flatMap((d) => d.sessions).find((s) => s.id === target.id)!;
    expect(done.derived_state).toBe('done');
    expect(done.minutes_actual).toBe(40);
    const after = demoConsistencyNow();
    expect(after.sessions_completed_14d).toBe(before.sessions_completed_14d + 1);
    expect(after.minutes_14d).toBeGreaterThan(before.minutes_14d);
  });

  it('rescheduling moves a session without losing it', () => {
    const target = useDemoStore
      .getState()
      .plan.days.flatMap((d) => d.sessions)
      .find((s) => s.scheduled_date === today() && s.derived_state === 'planned')!;
    const tomorrow = isoDay(new Date(Date.now() + 86_400_000));
    const updated = demoUpdateSession(target.id, 'reschedule', { to_date: tomorrow });
    const all = updated.days.flatMap((d) => d.sessions);
    expect(all.find((s) => s.id === target.id)?.status).toBe('rescheduled');
    expect(all.some((s) => s.scheduled_date === tomorrow && s.status === 'planned')).toBe(true);
  });

  it('toggling a roadmap task recomputes progress', () => {
    const first = buildDemoRoadmap().phases[0].milestones[0].tasks[0];
    const updated = demoUpdateRoadmapTask(first.id, 'done');
    expect(updated.progress).toBeGreaterThan(0);
    expect(updated.done_minutes).toBe(first.estimated_minutes);
    const back = demoUpdateRoadmapTask(first.id, 'pending');
    expect(back.progress).toBe(0);
  });

  it('applying the reinforcement adaptation is idempotent', () => {
    const once = demoApplyAdaptations(['reinforce:Machine Learning']);
    const phase2 = once.phases.find((p) => p.order === 2)!;
    expect(phase2.milestones.some((m) => m.title === 'Machine Learning reinforcement')).toBe(true);
    // Backend-faithful: the rule still holds, but re-applying adds nothing.
    const twice = demoApplyAdaptations(['reinforce:Machine Learning']);
    expect(twice.phases.find((p) => p.order === 2)!.milestones.filter((m) => m.title === 'Machine Learning reinforcement')).toHaveLength(1);
  });

  it('saving/unsaving/applying opportunities updates lists', () => {
    expect(demoSavedOpportunities()).toHaveLength(0);
    demoSaveOpportunity(1);
    expect(demoSavedOpportunities()).toHaveLength(1);
    demoMarkOpportunityApplied(1);
    expect(demoSavedOpportunities()[0].saved_status).toBe('applied');
    demoUnsaveOpportunity(1);
    expect(demoSavedOpportunities()).toHaveLength(0);
  });

  it('notification reads update the unread count', () => {
    const start = demoUnreadCount();
    expect(start).toBeGreaterThan(0);
    demoMarkNotificationRead(1);
    expect(demoUnreadCount()).toBe(start - 1);
    demoMarkAllNotificationsRead();
    expect(demoUnreadCount()).toBe(0);
  });

  it('class enrollment honors capacity', () => {
    expect(demoEnrollClass(1)).toEqual({ status: 'enrolled' });
    expect(demoEnrollClass(2)).toEqual({ status: 'waitlisted' }); // full cohort
  });

  it('assist replies are grounded in demo state', () => {
    const plan = demoExplainPlan();
    expect(plan.title).toMatch(/^Today: \d+ sessions/);
    expect(plan.bullets.length).toBeGreaterThan(0);
    const progress = demoExplainProgress();
    expect(progress.title).toContain('Roadmap at');
    expect(progress.bullets.some((b) => b.startsWith('Phase 1'))).toBe(true);
    const focus = demoFocusNow();
    expect(focus.title).toContain('Start with');
    const catchUp = demoCatchUp();
    expect(catchUp.title).toContain('missed');
    const conv = demoAsk('explain_plan');
    expect(conv.messages).toHaveLength(2);
    expect(conv.messages[1].title).toBe(plan.title);
  });

  it('shorten preview does not mutate; apply does', () => {
    const sessionsBefore = useDemoStore.getState().plan.days.flatMap((d) => d.sessions).filter((s) => s.scheduled_date === today() && s.status === 'planned').length;
    const preview = demoShortenPlan(45, false);
    expect(preview.applied).toBe(false);
    const sessionsAfterPreview = useDemoStore.getState().plan.days.flatMap((d) => d.sessions).filter((s) => s.scheduled_date === today() && s.status === 'planned').length;
    expect(sessionsAfterPreview).toBe(sessionsBefore);
    const applied = demoShortenPlan(45, true);
    expect(applied.applied).toBe(true);
  });
});

describe('auth demo-session lifecycle', () => {
  it('loginDemo is local-only and restores via initialize', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    try {
      await useAuth.getState().loginDemo();
      expect(useAuth.getState().mode).toBe('demo');
      expect(useAuth.getState().user?.email).toBe('demo@digitwin.app');
      expect(isDemoSession()).toBe(true);
      // Simulate app restart: fresh auth state, persisted demo flag.
      useAuth.setState({ token: null, user: null, mode: 'api', initialized: false });
      useDemoStore.getState().exit();
      await useAuth.getState().initialize();
      expect(useAuth.getState().mode).toBe('demo');
      expect(useAuth.getState().user?.display_name).toBe('Aarav Sharma');
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('logout from demo clears the session without network', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    try {
      await useAuth.getState().loginDemo();
      await useAuth.getState().logout();
      expect(useAuth.getState().mode).toBe('api');
      expect(useAuth.getState().token).toBeNull();
      expect(isDemoSession()).toBe(false);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

describe('offline acceptance walkthrough (network forced down)', () => {
  it('serves every core screen without fetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      throw new Error('network disabled for offline acceptance test');
    });
    try {
      await useAuth.getState().loginDemo();
      const token = useAuth.getState().token;
      // Home: goal/twin, today, insight, skills, top match.
      const twin = await api.get<{ goal: { target_role: string } }>('/api/v1/twin', token);
      expect(twin.goal.target_role).toBe('AI Engineer');
      const plan = await api.get<{ days: { day: string; sessions: { id: number }[] }[] }>('/api/v1/study/plans/current', token);
      const todaysSessions = plan.days.find((d) => d.day === today())?.sessions ?? [];
      expect(todaysSessions.length).toBeGreaterThan(0);
      const opps = await api.get<{ eligible: boolean; relevance: number }[]>('/api/v1/opportunities', token);
      expect(opps.filter((o) => o.eligible).length).toBeGreaterThan(0);
      // Twin tab.
      expect((twin as unknown as { twin: { stage: string } }).twin.stage).toBe('seeded');
      // Roadmap tab + toggle.
      const roadmap = await api.get<{ progress: number; phases: { milestones: { tasks: { id: number }[] }[] }[] }>('/api/v1/roadmaps/current', token);
      const taskId = roadmap.phases[0].milestones[0].tasks[0].id;
      const toggled = await api.patch<{ progress: number }>(`/api/v1/roadmaps/tasks/${taskId}`, { status: 'done' }, token);
      expect(toggled.progress).toBeGreaterThan(0);
      await api.patch(`/api/v1/roadmaps/tasks/${taskId}`, { status: 'pending' }, token);
      // Study tab + complete a session.
      const sessionId = plan.days
        .find((d) => d.day === today())!
        .sessions[0].id;
      const afterComplete = await api.post<{ days: { sessions: { id: number; derived_state: string }[] }[] }>(
        `/api/v1/study/sessions/${sessionId}/complete`,
        { minutes_actual: 40 },
        token,
      );
      expect(afterComplete.days.flatMap((d) => d.sessions).find((s) => s.id === sessionId)?.derived_state).toBe('done');
      // Consistency, notifications, tutors, classes, AI.
      const consistency = await api.get<{ streak_days: number }>('/api/v1/study/consistency', token);
      expect(consistency.streak_days).toBeGreaterThanOrEqual(1);
      const unread = await api.get<{ unread: number }>('/api/v1/notifications/unread-count', token);
      expect(unread.unread).toBeGreaterThan(0);
      const tutors = await api.get<unknown[]>('/api/v1/tutors', token);
      expect(tutors.length).toBeGreaterThan(0);
      const classes = await api.get<unknown[]>('/api/v1/classes', token);
      expect(classes.length).toBeGreaterThan(0);
      const convList = await api.get<{ id: number }[]>('/api/v1/ai/conversations', token);
      const thread = await api.post<{ messages: { title: string }[] }>(`/api/v1/ai/conversations/${convList[0].id}/messages`, { action: 'focus_now' }, token);
      expect(thread.messages.length).toBe(2);
      const adaptations = await api.get<unknown[]>('/api/v1/roadmaps/current/adaptations', token);
      expect(Array.isArray(adaptations) && adaptations.length).toBeGreaterThan(0);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('auth endpoints bypass the demo router so demo users can sign into real accounts', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ access_token: 'tok', user: { id: 1, email: 'a@b.c', display_name: 'A', created_at: '' } }), { status: 200 }),
    );
    useDemoStore.getState().enter();
    try {
      await expect(api.post('/api/v1/auth/login', { email: 'a@b.c', password: 'x' })).resolves.toMatchObject({ access_token: 'tok' });
      expect(fetchSpy).toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('demo router 404s unknown paths instead of hitting the network', () => {
    const res = demoHandle('GET', '/api/v1/admin/secrets', {});
    expect(res.status).toBe(404);
  });

  it('api client surfaces demo errors as ApiError without fetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    useDemoStore.getState().enter();
    try {
      await expect(api.get('/api/v1/study/sessions/99999', 'demo-local')).rejects.toMatchObject({ status: 404 });
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

