/**
 * Mobile-only offline demo session state.
 *
 * A zustand store holding the mutable seeded-demo snapshot for the
 * current demo visit: twin, roadmap, study plan, opportunities, tutors,
 * classes, notifications, and the AI conversation. Transitions mirror
 * backend semantics (completing a session does not auto-complete its
 * roadmap task; skipped work is excluded from progress; reinforcement
 * apply is idempotent).
 *
 * UI-free and network-free: safe to unit-test under node.
 */
import { create } from 'zustand';
import {
  applyDemoAdaptation,
  buildDemoClasses,
  buildDemoNotifications,
  buildDemoOpportunities,
  buildDemoPlan,
  buildDemoRoadmap,
  buildDemoTutorSessions,
  buildDemoTutors,
  buildDemoTwin,
  demoAdaptations,
  demoConsistency,
  isoDay,
  recomputePlanTotals,
  recomputeRoadmapTotals,
  resourcesForSkill,
} from './seed';
import type { AdaptationRecommendation, RoadmapDetail } from '../roadmap-types';
import type {
  AppNotification,
  ClassItem,
  MatchedOpportunity,
  Tutor,
  TutorSession,
} from '../ecosystem-types';
import type { AssistResult, Consistency, StudyPlan } from '../study-types';
import type { TwinAggregate } from '../twin-types';

export interface DemoMessage {
  id: number;
  role: 'user' | 'assistant';
  title: string;
  body: string | null;
  bullets: string[];
}

export interface DemoConversation {
  id: number;
  messages: DemoMessage[];
}

interface DemoState {
  active: boolean;
  twin: TwinAggregate;
  roadmap: RoadmapDetail;
  plan: StudyPlan;
  opportunities: MatchedOpportunity[];
  tutors: Tutor[];
  tutorSessions: TutorSession[];
  classes: ClassItem[];
  notifications: AppNotification[];
  conversation: DemoConversation;
  nextIds: { session: number; message: number; notification: number; tutorSession: number };
  reset: () => void;
  enter: () => void;
  exit: () => void;
}

function freshState(): Omit<DemoState, 'active' | 'reset' | 'enter' | 'exit'> {
  const plan = buildDemoPlan();
  const sessions = plan.days.flatMap((d) => d.sessions);
  return {
    twin: buildDemoTwin(),
    roadmap: buildDemoRoadmap(),
    plan,
    opportunities: buildDemoOpportunities(),
    tutors: buildDemoTutors(),
    tutorSessions: buildDemoTutorSessions(),
    classes: buildDemoClasses(),
    notifications: buildDemoNotifications(plan),
    conversation: { id: 1, messages: [] },
    nextIds: {
      session: Math.max(0, ...sessions.map((s) => s.id)) + 1,
      message: 1,
      notification: 3,
      tutorSession: 1,
    },
  };
}

export const useDemoStore = create<DemoState>()((set) => ({
  active: false,
  ...freshState(),
  reset: () => set({ ...freshState(), active: true }),
  enter: () => set({ ...freshState(), active: true }),
  exit: () => set({ active: false }),
}));

export function isDemoSession(): boolean {
  return useDemoStore.getState().active;
}

// ---------------------------------------------------------------------------
// Read helpers
// ---------------------------------------------------------------------------

export function demoTwin(): TwinAggregate {
  return useDemoStore.getState().twin;
}

export function demoRoadmap(): RoadmapDetail {
  return useDemoStore.getState().roadmap;
}

export function demoPlan(): StudyPlan {
  return useDemoStore.getState().plan;
}

export function demoConsistencyNow(): Consistency {
  return demoConsistency(demoPlan());
}

export function demoAdaptationsNow(): AdaptationRecommendation[] {
  const { roadmap, twin } = useDemoStore.getState();
  return demoAdaptations(roadmap, twin);
}

export function demoOpportunities(type?: string): MatchedOpportunity[] {
  const list = useDemoStore.getState().opportunities;
  return type && type !== 'all' ? list.filter((o) => o.type === type) : list;
}

export function demoSavedOpportunities(): MatchedOpportunity[] {
  return useDemoStore.getState().opportunities.filter((o) => o.saved);
}

export function demoUnreadCount(): number {
  return useDemoStore.getState().notifications.filter((n) => n.read_at === null).length;
}

// ---------------------------------------------------------------------------
// Transitions (each returns the updated aggregate the screens cache)
// ---------------------------------------------------------------------------

export function demoUpdateSession(
  sessionId: number,
  action: 'complete' | 'start' | 'skip' | 'reschedule',
  payload: { minutes_actual?: number | null; reason?: string | null; to_date?: string },
): StudyPlan {
  const { plan, nextIds } = useDemoStore.getState();
  const today = isoDay(new Date());
  let days = plan.days.map((d) => ({ ...d, sessions: [...d.sessions] }));
  const locate = (): { dayIndex: number; index: number } | null => {
    for (let di = 0; di < days.length; di += 1) {
      const si = days[di].sessions.findIndex((s) => s.id === sessionId);
      if (si >= 0) return { dayIndex: di, index: si };
    }
    return null;
  };
  const found = locate();
  if (!found) throw demoHttp(404, 'Session not found.');
  const current = days[found.dayIndex].sessions[found.index];
  if (action === 'complete') {
    days[found.dayIndex].sessions[found.index] = {
      ...current,
      status: 'done',
      derived_state: 'done',
      minutes_actual: payload.minutes_actual ?? current.minutes_planned,
    };
  } else if (action === 'start') {
    days[found.dayIndex].sessions[found.index] = { ...current, status: 'in_progress', derived_state: 'in_progress' };
  } else if (action === 'skip') {
    days[found.dayIndex].sessions[found.index] = {
      ...current,
      status: 'skipped',
      derived_state: 'skipped',
      reason: payload.reason ?? null,
    };
  } else {
    const toDate = payload.to_date ?? addDaysSafe(today, 1);
    const moved = { ...current, scheduled_date: toDate, status: 'planned', derived_state: 'planned', order: 99 };
    days[found.dayIndex].sessions[found.index] = { ...current, status: 'rescheduled', derived_state: 'rescheduled' };
    const target = days.findIndex((d) => d.day === toDate);
    if (target >= 0) {
      days[target] = { ...days[target], sessions: [...days[target].sessions, { ...moved, id: nextIds.session, order: days[target].sessions.length + 1 }] };
    } else {
      days = [...days, { day: toDate, kind: 'study', budget_minutes: 120, used_minutes: 0, sessions: [{ ...moved, id: nextIds.session, order: 1 }], explanation: 'Rescheduled work landed here.' }];
      days.sort((a, b) => (a.day < b.day ? -1 : 1));
    }
    useDemoStore.setState({ nextIds: { ...nextIds, session: nextIds.session + 1 } });
  }
  const updated = recomputePlanTotals({ ...plan, days });
  useDemoStore.setState({ plan: updated });
  return updated;
}

function addDaysSafe(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + n);
  return isoDay(d);
}

export function demoUpdateRoadmapTask(taskId: number, status: string): RoadmapDetail {
  const { roadmap } = useDemoStore.getState();
  if (!['pending', 'in_progress', 'done', 'skipped'].includes(status)) throw demoHttp(422, 'Invalid status.');
  let seen = false;
  const phases = roadmap.phases.map((p) => ({
    ...p,
    milestones: p.milestones.map((m) => ({
      ...m,
      tasks: m.tasks.map((t) => {
        if (t.id !== taskId) return t;
        seen = true;
        return { ...t, status };
      }),
    })),
  }));
  if (!seen) throw demoHttp(404, 'Task not found.');
  const updated = recomputeRoadmapTotals({ ...roadmap, phases });
  useDemoStore.setState({ roadmap: updated });
  return updated;
}

export function demoApplyAdaptations(ids: string[]): RoadmapDetail {
  let roadmap = useDemoStore.getState().roadmap;
  for (const id of ids) roadmap = applyDemoAdaptation(roadmap, id);
  useDemoStore.setState({ roadmap });
  return roadmap;
}

function setOpportunitySaved(id: number, saved: boolean, status?: string): void {
  const { opportunities } = useDemoStore.getState();
  if (!opportunities.some((o) => o.id === id)) throw demoHttp(404, 'Opportunity not found.');
  useDemoStore.setState({
    opportunities: opportunities.map((o) =>
      o.id === id ? { ...o, saved, saved_status: saved ? (status ?? o.saved_status ?? 'saved') : null } : o,
    ),
  });
}

export function demoSaveOpportunity(id: number): void {
  setOpportunitySaved(id, true, 'saved');
}

export function demoUnsaveOpportunity(id: number): void {
  setOpportunitySaved(id, false);
}

export function demoMarkOpportunityApplied(id: number): void {
  const opp = useDemoStore.getState().opportunities.find((o) => o.id === id);
  if (!opp) throw demoHttp(404, 'Opportunity not found.');
  setOpportunitySaved(id, true, 'applied');
}

export function demoEnrollClass(id: number): { status: string } {
  const { classes } = useDemoStore.getState();
  const cls = classes.find((c) => c.id === id);
  if (!cls) throw demoHttp(404, 'Class not found.');
  if (cls.status !== 'open') throw demoHttp(422, 'This class is not open for enrollment.');
  if (cls.enrollment_status) return { status: cls.enrollment_status };
  const status = cls.spots_left === 0 ? 'waitlisted' : 'enrolled';
  useDemoStore.setState({
    classes: classes.map((c) =>
      c.id === id
        ? { ...c, enrollment_status: status, enrolled_count: status === 'enrolled' ? c.enrolled_count + 1 : c.enrolled_count, spots_left: status === 'enrolled' ? Math.max(c.spots_left - 1, 0) : c.spots_left }
        : c,
    ),
  });
  return { status };
}

export function demoRequestTutorSession(tutorId: number, payload: { subject?: string; scheduled_at?: string; duration_minutes?: number }): TutorSession {
  const { tutors, tutorSessions, nextIds } = useDemoStore.getState();
  const tutor = tutors.find((t) => t.id === tutorId);
  if (!tutor) throw demoHttp(404, 'Tutor not found.');
  if (tutor.status !== 'available') throw demoHttp(422, 'This tutor is not available right now.');
  if (!payload.subject) throw demoHttp(422, 'Pick a subject first.');
  const session: TutorSession = {
    id: nextIds.tutorSession,
    tutor_id: tutor.id,
    tutor_name: tutor.name,
    subject: payload.subject,
    scheduled_at: payload.scheduled_at ?? new Date().toISOString(),
    duration_minutes: payload.duration_minutes ?? 60,
    status: 'requested',
    note: null,
  };
  useDemoStore.setState({
    tutorSessions: [...tutorSessions, session],
    nextIds: { ...nextIds, tutorSession: nextIds.tutorSession + 1 },
  });
  return session;
}

export function demoMarkNotificationRead(id: number): void {
  const { notifications } = useDemoStore.getState();
  if (!notifications.some((n) => n.id === id)) throw demoHttp(404, 'Notification not found.');
  useDemoStore.setState({
    notifications: notifications.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n)),
  });
}

export function demoMarkAllNotificationsRead(): number {
  const { notifications } = useDemoStore.getState();
  const now = new Date().toISOString();
  const count = notifications.filter((n) => n.read_at === null).length;
  useDemoStore.setState({ notifications: notifications.map((n) => (n.read_at === null ? { ...n, read_at: now } : n)) });
  return count;
}

// ---------------------------------------------------------------------------
// Assist + AI replies (deterministic, grounded in demo state)
// ---------------------------------------------------------------------------

function todayRemaining() {
  const today = isoDay(new Date());
  return demoPlan()
    .days.flatMap((d) => d.sessions)
    .filter((s) => s.scheduled_date === today && ['planned', 'in_progress'].includes(s.status))
    .sort((a, b) => a.order - b.order);
}

function findRoadmapTask(taskId: number) {
  for (const phase of demoRoadmap().phases) {
    for (const milestone of phase.milestones) {
      const task = milestone.tasks.find((t) => t.id === taskId);
      if (task) return { task, phaseTitle: phase.title, milestoneTitle: milestone.title };
    }
  }
  return null;
}

export function demoExplainPlan(): AssistResult {
  const sessions = todayRemaining();
  if (sessions.length === 0) {
    return {
      title: 'Nothing scheduled today',
      body: 'Today has no remaining sessions — either the week is fully done or nothing was planned. Generating a fresh week pulls carry-over forward automatically.',
      bullets: [],
      applied: false,
      changes: [],
    };
  }
  const total = sessions.reduce((a, s) => a + s.minutes_planned, 0);
  return {
    title: `Today: ${sessions.length} sessions, ${total} min`,
    body: `Ordered by roadmap dependencies — each item unlocks the next. Starting with '${sessions[0].task_title}' keeps phase momentum.`,
    bullets: sessions.map((s) => `${s.minutes_planned} min — ${s.task_title}`),
    applied: false,
    changes: [],
  };
}

export function demoExplainTask(taskId: number): AssistResult {
  const found = findRoadmapTask(taskId);
  if (!found) return { title: 'Task not found', body: 'This task does not exist.', bullets: [], applied: false, changes: [] };
  const { task, phaseTitle, milestoneTitle } = found;
  const skill = demoTwin().skills.find((s) => s.name.toLowerCase() === (task.skill_name ?? '').toLowerCase());
  const skillNote = skill ? `Your ${skill.name} sits at ${skill.confidence}%. ` : '';
  return {
    title: task.title,
    body: `A ${task.estimated_minutes}-minute ${task.kind} step in ${phaseTitle} → ${milestoneTitle}. ${skillNote}Work through it, then mark it done so the Twin records evidence.`,
    bullets: [],
    applied: false,
    changes: [],
  };
}

export function demoShortenPlan(minutes: number, apply: boolean): AssistResult {
  const sessions = todayRemaining();
  if (sessions.length === 0) return { title: 'Nothing to shorten', body: 'Today has no remaining sessions.', bullets: [], applied: false, changes: [] };
  const kept: typeof sessions = [];
  const moved: typeof sessions = [];
  let used = 0;
  for (const s of sessions) {
    if (used + s.minutes_planned <= minutes) {
      kept.push(s);
      used += s.minutes_planned;
    } else moved.push(s);
  }
  if (moved.length === 0) {
    return { title: 'Already fits', body: `Today's remaining work is ${used} min — inside your ${minutes}-minute budget. No changes needed.`, bullets: [], applied: false, changes: [] };
  }
  const tomorrow = addDaysSafe(isoDay(new Date()), 1);
  const changes = moved.map((s) => ({ session_id: s.id, title: s.task_title, to: tomorrow }));
  const body = kept.length > 0
    ? `Keeping ${used} min today (${kept.length} session(s)) and moving ${moved.length} to tomorrow, lowest dependency-order priority first. Carried work is never moved — it stays today.`
    : `Nothing fits ${minutes} min, so everything moves to tomorrow in order. Consider a rest day instead.`;
  if (!apply) {
    return { title: `Proposed: ${used} min today, ${moved.length} moved`, body: `${body} Review, then apply to reschedule.`, bullets: changes.map((c) => c.title), applied: false, changes };
  }
  for (const s of moved) demoUpdateSession(s.id, 'reschedule', { to_date: tomorrow });
  return { title: `Shortened to ~${used} min today`, body: `${body} Moved sessions keep their links, so progress still counts.`, bullets: changes.map((c) => c.title), applied: true, changes };
}

export function demoExplainProgress(): AssistResult {
  const roadmap = demoRoadmap();
  const consistency = demoConsistencyNow();
  return {
    title: `Roadmap at ${roadmap.progress}%`,
    body:
      `${roadmap.done_minutes} of ${roadmap.total_minutes} task-minutes done. ` +
      `${consistency.explanation} Roadmap progress moves only when roadmap tasks finish — ` +
      "study sessions alone don't count until their task is marked done.",
    bullets: roadmap.phases.map((p) => `Phase ${p.order} ${p.title}: ${p.progress}%`),
    applied: false,
    changes: [],
  };
}

export function demoFocusNow(): AssistResult {
  const sessions = todayRemaining();
  if (sessions.length > 0) {
    const [first, ...rest] = sessions;
    return {
      title: `Start with “${first.task_title}” (${first.minutes_planned} min)`,
      body: 'It leads today\u2019s plan in dependency order — finishing it unlocks what follows and feeds the Twin fresh evidence.',
      bullets: [rest.length > 0 ? `Then: ${rest.length} more today` : 'Then: today is clear'],
      applied: false,
      changes: [],
    };
  }
  for (const phase of demoRoadmap().phases) {
    for (const milestone of phase.milestones) {
      const task = milestone.tasks.find((t) => ['pending', 'in_progress'].includes(t.status));
      if (task) {
        return {
          title: `Next up: “${task.title}”`,
          body: `First unfinished task in ${phase.title} → ${milestone.title} (${task.estimated_minutes} min). Plan a week to schedule it against your time.`,
          bullets: [`Skill: ${task.skill_name ?? 'general'}`],
          applied: false,
          changes: [],
        };
      }
    }
  }
  return { title: 'Everything is done', body: 'Every roadmap task is finished or skipped. Generate a fresh roadmap to set the next trajectory.', bullets: [], applied: false, changes: [] };
}

export function demoCatchUp(): AssistResult {
  const missed = demoPlan().days.flatMap((d) => d.sessions).filter((s) => s.derived_state === 'missed');
  if (missed.length === 0) {
    return { title: 'Nothing missed', body: 'Every planned session this week is done, skipped deliberately, or still ahead. Keep the streak.', bullets: [], applied: false, changes: [] };
  }
  const minutes = missed.reduce((a, s) => a + s.minutes_planned, 0);
  return {
    title: `${missed.length} missed sessions · ${minutes} min behind`,
    body: 'Missed work never auto-deletes: replanning the week pulls it forward in dependency order, and carried items lead so nothing compounds silently.',
    bullets: missed.slice(0, 5).map((s) => `${s.task_title} (${s.minutes_planned} min, was ${s.scheduled_date})`),
    applied: false,
    changes: [],
  };
}

const ACTION_LABELS: Record<string, string> = {
  explain_plan: 'Explain today',
  focus_now: 'What should I focus on?',
  explain_progress: 'Explain progress',
  catch_up: 'Catch me up',
  shorten_plan: 'Compress my day',
};

export function demoAsk(action: string, minutes?: number): DemoConversation {
  const { conversation, nextIds } = useDemoStore.getState();
  const builders: Record<string, () => AssistResult> = {
    explain_plan: demoExplainPlan,
    focus_now: demoFocusNow,
    explain_progress: demoExplainProgress,
    catch_up: demoCatchUp,
    shorten_plan: () => demoShortenPlan(minutes ?? 45, false),
  };
  const build = builders[action];
  const reply: AssistResult = build
    ? build()
    : { title: 'I work from your state, not open chat', body: 'Try: explain today, explain progress, catch me up, or compress my day.', bullets: [], applied: false, changes: [] };
  const userMsg: DemoMessage = { id: nextIds.message, role: 'user', title: ACTION_LABELS[action] ?? action, body: null, bullets: [] };
  const aiMsg: DemoMessage = { id: nextIds.message + 1, role: 'assistant', title: reply.title, body: reply.body, bullets: reply.bullets };
  const updated: DemoConversation = { ...conversation, messages: [...conversation.messages, userMsg, aiMsg] };
  useDemoStore.setState({ conversation: updated, nextIds: { ...nextIds, message: nextIds.message + 2 } });
  return updated;
}

export function demoSessionDetail(sessionId: number) {
  const session = demoPlan().days.flatMap((d) => d.sessions).find((s) => s.id === sessionId);
  if (!session) throw demoHttp(404, 'Session not found.');
  return { ...session, resources: resourcesForSkill(session.skill_name) };
}

// ---------------------------------------------------------------------------
// Local HTTP error (translated to ApiError at the api.ts boundary)
// ---------------------------------------------------------------------------

export interface DemoHttpError {
  status: number;
  message: string;
}

export function demoHttp(status: number, message: string): DemoHttpError {
  return { status, message };
}

export function isDemoHttpError(e: unknown): e is DemoHttpError {
  return typeof e === 'object' && e !== null && 'status' in e && 'message' in e;
}
