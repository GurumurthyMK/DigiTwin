/**
 * Offline demo request router (mobile-only).
 *
 * Serves the same REST surface the screens already call, backed by the
 * local demo store. Unknown paths return 404 — demo mode must never
 * silently fall back to the network.
 */
import {
  demoAdaptationsNow,
  demoApplyAdaptations,
  demoAsk,
  demoCatchUp,
  demoConsistencyNow,
  demoEnrollClass,
  demoExplainPlan,
  demoExplainProgress,
  demoExplainTask,
  demoFocusNow,
  demoMarkAllNotificationsRead,
  demoMarkNotificationRead,
  demoMarkOpportunityApplied,
  demoOpportunities,
  demoPlan,
  demoRequestTutorSession,
  demoRoadmap,
  demoSavedOpportunities,
  demoSaveOpportunity,
  demoSessionDetail,
  demoShortenPlan,
  demoTwin,
  demoUnreadCount,
  demoUnsaveOpportunity,
  demoUpdateRoadmapTask,
  demoUpdateSession,
  isDemoHttpError,
  useDemoStore,
} from './store';

export interface DemoResult {
  status: number;
  body: unknown;
}

function ok(body: unknown): DemoResult {
  return { status: 200, body };
}

type Handler = (params: Record<string, string>, query: URLSearchParams, payload: Record<string, unknown>) => DemoResult;

function route(pattern: RegExp, methods: string[], handler: Handler) {
  return { pattern, methods, handler };
}

const ROUTES = [
  route(/^\/api\/v1\/onboarding\/status$/, ['GET'], () =>
    ok({ completed: true, profile_completeness: 1.0 }),
  ),
  route(/^\/api\/v1\/onboarding\/complete$/, ['POST'], () => ok({ completed: true })),
  route(/^\/api\/v1\/twin$/, ['GET'], () => ok(demoTwin())),
  route(/^\/api\/v1\/opportunities$/, ['GET'], (_, query) =>
    ok(demoOpportunities(query.get('type') ?? undefined)),
  ),
  route(/^\/api\/v1\/opportunities\/saved$/, ['GET'], () => ok(demoSavedOpportunities())),
  route(/^\/api\/v1\/opportunities\/(\d+)$/, ['GET'], (p) => {
    const opp = demoOpportunities().find((o) => o.id === Number(p[1]));
    if (!opp) return { status: 404, body: { detail: 'Opportunity not found.' } };
    return ok(opp);
  }),
  route(/^\/api\/v1\/opportunities\/(\d+)\/save$/, ['POST'], (p) => {
    demoSaveOpportunity(Number(p[1]));
    return ok({ saved: true });
  }),
  route(/^\/api\/v1\/opportunities\/(\d+)\/save$/, ['DELETE'], (p) => {
    demoUnsaveOpportunity(Number(p[1]));
    return ok({ saved: false });
  }),
  route(/^\/api\/v1\/opportunities\/(\d+)\/save$/, ['PATCH'], (p, _, payload) => {
    if (payload['status'] === 'applied') demoMarkOpportunityApplied(Number(p[1]));
    else demoSaveOpportunity(Number(p[1]));
    return ok({ saved: true });
  }),
  route(/^\/api\/v1\/study\/plans\/current$/, ['GET'], () => ok(demoPlan())),
  route(/^\/api\/v1\/study\/plans\/generate$/, ['POST'], () => ok(demoPlan())),
  route(/^\/api\/v1\/study\/sessions\/(\d+)$/, ['GET'], (p) => ok(demoSessionDetail(Number(p[1])))),
  route(/^\/api\/v1\/study\/sessions\/(\d+)\/(complete|start|skip|reschedule)$/, ['POST'], (p, _, payload) =>
    ok(
      demoUpdateSession(Number(p[1]), p[2] as 'complete' | 'start' | 'skip' | 'reschedule', {
        minutes_actual: typeof payload['minutes_actual'] === 'number' ? payload['minutes_actual'] : null,
        reason: typeof payload['reason'] === 'string' ? payload['reason'] : null,
        to_date: typeof payload['to_date'] === 'string' ? payload['to_date'] : undefined,
      }),
    ),
  ),
  route(/^\/api\/v1\/study\/assist$/, ['POST'], (_, __, payload) => {
    const action = String(payload['action'] ?? '');
    if (action === 'explain_plan') return ok(demoExplainPlan());
    if (action === 'explain_task') return ok(demoExplainTask(Number(payload['task_id'])));
    if (action === 'explain_progress') return ok(demoExplainProgress());
    if (action === 'shorten_plan') {
      return ok(demoShortenPlan(Number(payload['minutes'] ?? 30), payload['apply'] === true));
    }
    return { status: 422, body: { detail: `Unknown assist action: ${action}.` } };
  }),
  route(/^\/api\/v1\/study\/consistency$/, ['GET'], () => ok(demoConsistencyNow())),
  route(/^\/api\/v1\/roadmaps\/current$/, ['GET'], () => ok(demoRoadmap())),
  route(/^\/api\/v1\/roadmaps\/generate$/, ['POST'], () => ok(demoRoadmap())),
  route(/^\/api\/v1\/roadmaps\/tasks\/(\d+)$/, ['PATCH'], (p, _, payload) =>
    ok(demoUpdateRoadmapTask(Number(p[1]), String(payload['status'] ?? 'pending'))),
  ),
  route(/^\/api\/v1\/roadmaps\/current\/adaptations$/, ['GET'], () => ok(demoAdaptationsNow())),
  route(/^\/api\/v1\/roadmaps\/current\/adaptations\/apply$/, ['POST'], (_, __, payload) =>
    ok(demoApplyAdaptations(Array.isArray(payload['recommendation_ids']) ? (payload['recommendation_ids'] as string[]) : [])),
  ),
  route(/^\/api\/v1\/ai\/conversations$/, ['GET'], () => ok([{ id: 1 }])),
  route(/^\/api\/v1\/ai\/conversations$/, ['POST'], () => ok(useDemoStore.getState().conversation)),
  route(/^\/api\/v1\/ai\/conversations\/(\d+)$/, ['GET'], () => ok(useDemoStore.getState().conversation)),
  route(/^\/api\/v1\/ai\/conversations\/(\d+)\/messages$/, ['POST'], (_, __, payload) => {
    const action = String(payload['action'] ?? '');
    if (action === 'explain_plan') return ok(demoExplainPlan());
    if (action === 'focus_now') return ok(demoFocusNow());
    if (action === 'explain_progress') return ok(demoExplainProgress());
    if (action === 'catch_up') return ok(demoCatchUp());
    if (action === 'shorten_plan') return ok(demoShortenPlan(Number(payload['minutes'] ?? 45), false));
    return { status: 422, body: { detail: `Unknown AI action: ${action}.` } };
  }),
  route(/^\/api\/v1\/tutors$/, ['GET'], () => ok(useDemoStore.getState().tutors)),
  route(/^\/api\/v1\/tutors\/sessions\/mine$/, ['GET'], () => ok(useDemoStore.getState().tutorSessions)),
  route(/^\/api\/v1\/tutors\/(\d+)$/, ['GET'], (p) => {
    const tutor = useDemoStore.getState().tutors.find((t) => t.id === Number(p[1]));
    if (!tutor) return { status: 404, body: { detail: 'Tutor not found.' } };
    return ok(tutor);
  }),
  route(/^\/api\/v1\/tutors\/(\d+)\/request$/, ['POST'], (p, _, payload) =>
    ok(
      demoRequestTutorSession(Number(p[1]), {
        subject: typeof payload['subject'] === 'string' ? payload['subject'] : undefined,
        scheduled_at: typeof payload['scheduled_at'] === 'string' ? payload['scheduled_at'] : undefined,
        duration_minutes: typeof payload['duration_minutes'] === 'number' ? payload['duration_minutes'] : undefined,
      }),
    ),
  ),
  route(/^\/api\/v1\/classes$/, ['GET'], () => ok(useDemoStore.getState().classes)),
  route(/^\/api\/v1\/classes\/(\d+)\/enroll$/, ['POST'], (p) => ok(demoEnrollClass(Number(p[1])))),
  route(/^\/api\/v1\/notifications$/, ['GET'], () => ok(useDemoStore.getState().notifications)),
  route(/^\/api\/v1\/notifications\/unread-count$/, ['GET'], () => ok({ unread: demoUnreadCount() })),
  route(/^\/api\/v1\/notifications\/digest$/, ['POST'], () => ok([])),
  route(/^\/api\/v1\/notifications\/read-all$/, ['POST'], () => ok({ marked: demoMarkAllNotificationsRead() })),
  route(/^\/api\/v1\/notifications\/(\d+)\/read$/, ['PATCH'], (p) => {
    demoMarkNotificationRead(Number(p[1]));
    return ok({ ok: true });
  }),
];

/**
 * Handle a demo-mode request locally. Never touches the network.
 * AI quick actions also persist to the demo conversation so the AI tab
 * thread accumulates like the server-backed flow.
 */
export function demoHandle(method: string, path: string, payload: unknown): DemoResult {
  const [pathname, search] = path.split('?');
  const query = new URLSearchParams(search ?? '');
  for (const r of ROUTES) {
    const m = r.pattern.exec(pathname ?? '');
    if (!m) continue;
    if (!r.methods.includes(method)) return { status: 405, body: { detail: 'Method not allowed in demo.' } };
    const params: Record<string, string> = {};
    m.forEach((v, i) => {
      params[String(i)] = v;
    });
    try {
      const body = (payload ?? {}) as Record<string, unknown>;
      // AI tab posts persist user+assistant messages to the thread.
      if (/^\/api\/v1\/ai\/conversations\/\d+\/messages$/.test(pathname ?? '') && method === 'POST') {
        const action = String(body['action'] ?? '');
        demoAsk(action, typeof body['minutes'] === 'number' ? body['minutes'] : undefined);
        return ok(useDemoStore.getState().conversation);
      }
      return r.handler(params, query, body);
    } catch (e) {
      if (isDemoHttpError(e)) return { status: e.status, body: { detail: e.message } };
      throw e;
    }
  }
  return { status: 404, body: { detail: `No demo fixture for ${method} ${pathname}.` } };
}
