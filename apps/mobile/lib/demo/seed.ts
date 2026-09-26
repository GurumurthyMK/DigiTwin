/**
 * Offline seeded-demo fixtures (mobile-only).
 *
 * Mirrors the backend's deterministic demo model so the APK can be
 * demonstrated with no network:
 * - twin math + copy follow apps/api twin/builder.py + twin/service.py
 *   (band thresholds, capacity rule, pace template, evidence strings),
 * - roadmap content follows the AI-Engineer template in
 *   apps/api roadmap/templates.py (generator "template-v1"),
 * - opportunity scoring ports opportunities/matching.py,
 * - catalog/tutor/class seeds mirror opportunities/seed.py and
 *   learning/seed.py with deadlines relative to today,
 * - assist/AI reply shapes mirror study/assist.py and ai/service.py.
 *
 * Dates are generated relative to *today* so "Today/Study" always has
 * content. Nothing here touches the network; the demo router serves it.
 */
import type {
  AdaptationRecommendation,
  RoadmapDetail,
  RoadmapPhase,
  RoadmapTask,
} from '../roadmap-types';
import type {
  AppNotification,
  ClassItem,
  MatchedOpportunity,
  Tutor,
  TutorSession,
} from '../ecosystem-types';
import type {
  LinkedResource,
  StudyDay,
  StudyPlan,
  StudySessionItem,
} from '../study-types';
import type { TwinAggregate, UserPublic } from '../twin-types';

export const DEMO_EMAIL = 'demo@digitwin.app';
/** Local-only session marker. Never sent to the backend (demo mode makes no API calls). */
export const DEMO_TOKEN = 'demo-local';

export function demoUser(): UserPublic {
  return {
    id: 0,
    email: DEMO_EMAIL,
    display_name: 'Aarav Sharma',
    created_at: new Date().toISOString(),
  };
}

/** Python's round() uses banker's rounding; mirror it for scoring fidelity. */
export function bankersRound(n: number): number {
  const floor = Math.floor(n);
  const diff = n - floor;
  if (diff < 0.5) return floor;
  if (diff > 0.5) return floor + 1;
  return floor % 2 === 0 ? floor : floor + 1;
}

export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDaysISO(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + n);
  return isoDay(d);
}

export function mondayOfWeek(ref: Date): string {
  const d = new Date(ref);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return isoDay(d);
}

// ---------------------------------------------------------------------------
// Twin (builder.py rules)
// ---------------------------------------------------------------------------

const DEMO_SKILLS = [
  { id: 1, name: 'Python', confidence: 72 },
  { id: 2, name: 'Mathematics', confidence: 54 },
  { id: 3, name: 'Machine Learning', confidence: 31 },
  { id: 4, name: 'SQL', confidence: 63 },
] as const;

export function skillBand(confidence: number): string {
  if (confidence >= 70) return 'strong';
  if (confidence >= 40) return 'developing';
  return 'emerging';
}

export function buildDemoTwin(): TwinAggregate {
  const weekday = 2;
  const weekend = 4;
  const capacity = 5 * weekday + 2 * weekend; // 18
  const timeline = 10;
  const weeks = timeline * 4.33;
  const required = Math.round((300 / weeks) * 10) / 10; // 6.9
  const onTrack = capacity >= required;
  const interests = ['Machine Learning', 'Backend', 'Open Source'];
  const ordered = [...DEMO_SKILLS].sort((a, b) => a.confidence - b.confidence);
  const now = new Date().toISOString();
  return {
    twin: {
      stage: 'seeded',
      weekly_capacity_hours: capacity,
      pace: {
        verdict: onTrack ? 'on_track' : 'stretched',
        weekly_capacity_hours: capacity,
        required_weekly_hours: required,
        timeline_months: timeline,
        explanation:
          `Your availability gives ~${capacity}h/week. A rough 300h effort ` +
          `estimate spread over ${timeline} months needs ~${required}h/week, ` +
          `so this pace looks ${onTrack ? 'sustainable' : 'tight — expect plan compression or a longer timeline'}. ` +
          `The 300h figure is a placeholder until roadmap calibration (Phase 3).`,
      },
      strengths: ['Python'],
      development_areas: ordered.slice(0, 3).map((s) => ({
        skill: s.name,
        confidence: s.confidence,
        reason:
          `Self-assessed at ${s.confidence}%, the lowest of your stated skills. ` +
          `Early roadmap phases should reinforce ${s.name} before it becomes a blocker.`,
      })),
      stage_explanation:
        'Seeded from onboarding self-assessment. Confidence across the Twin is medium at best ' +
        'until observed learning activity arrives; every belief below links to its evidence.',
      capacity_explanation:
        `5 × ${weekday}h weekdays + 2 × ${weekend}h weekends. ` +
        'Update availability any time; the Twin recomputes pace from the same rule.',
      interests_note: `Interests (${interests.join(', ')}) will steer resource and project recommendations.`,
      builder: 'heuristic-v1',
      created_at: now,
      updated_at: now,
      latest_snapshot: { id: 1, reason: 'onboarding', created_at: now },
    },
    education: {
      university: 'Indian Institute of Technology, Delhi',
      degree: 'B.Tech',
      department: 'Computer Science',
      year: 2,
      semester: 4,
      subjects: ['Data Structures', 'Linear Algebra', 'DBMS'],
    },
    goal: {
      id: 1,
      target_role: 'AI Engineer',
      domain: 'Machine Learning',
      outcome: 'Internship-ready portfolio',
      timeline_months: timeline,
    },
    profile: {
      interests,
      experience_text: 'Built a course project REST API with Flask and Postgres.',
      projects: ['Campus event API'],
      weekday_hours: weekday,
      weekend_hours: weekend,
      preferred_windows: ['evening'],
      learning_formats: ['video', 'practice'],
      study_style: 'Practice-first',
      onboarding_completed: true,
    },
    skills: DEMO_SKILLS.map((s) => ({
      id: s.id,
      name: s.name,
      confidence: s.confidence,
      band: skillBand(s.confidence),
      evidence_confidence: 'medium',
      evidence: [
        `Self-assessed at ${s.confidence}% during onboarding.`,
        'No observed learning activity yet — confidence stays medium until sessions complete.',
      ],
    })),
    profile_completeness: 1.0,
  };
}

// ---------------------------------------------------------------------------
// Roadmap (AI-Engineer template-v1)
// ---------------------------------------------------------------------------

interface TaskSeed {
  title: string;
  kind: string;
  minutes: number;
  skill: string;
}

interface MilestoneSeed {
  title: string;
  description: string;
  tasks: TaskSeed[];
}

interface PhaseSeed {
  title: string;
  description: string;
  focus: string[];
  status: string;
  milestones: MilestoneSeed[];
}

const ROADMAP_SEED: PhaseSeed[] = [
  {
    title: 'Foundations',
    description: 'Python fluency and the mathematics that ML builds on.',
    focus: ['Python', 'Mathematics'],
    status: 'active',
    milestones: [
      {
        title: 'Python fluency',
        description: 'Write idiomatic Python without reaching for tutorials.',
        tasks: [
          { title: 'Functions, decorators and generators', kind: 'learn', minutes: 45, skill: 'Python' },
          { title: 'OOP refresh: classes and data modelling', kind: 'practice', minutes: 40, skill: 'Python' },
          { title: 'Solve 5 idiom drills', kind: 'practice', minutes: 45, skill: 'Python' },
          { title: 'Mini-quiz: Python fluency check', kind: 'assess', minutes: 20, skill: 'Python' },
        ],
      },
      {
        title: 'Math for ML',
        description: 'Vectors, matrices and probability intuition.',
        tasks: [
          { title: 'Vectors and matrices, visualized', kind: 'learn', minutes: 40, skill: 'Mathematics' },
          { title: 'Probability essentials for ML', kind: 'learn', minutes: 45, skill: 'Mathematics' },
          { title: 'NumPy practice set', kind: 'practice', minutes: 50, skill: 'Mathematics' },
          { title: 'Mini-quiz: math readiness check', kind: 'assess', minutes: 20, skill: 'Mathematics' },
        ],
      },
    ],
  },
  {
    title: 'Core ML',
    description: 'Classical models, evaluation, and working with data.',
    focus: ['Machine Learning', 'Statistics', 'SQL'],
    status: 'upcoming',
    milestones: [
      {
        title: 'Models and evaluation',
        description: 'Regression to trees, and knowing when to trust them.',
        tasks: [
          { title: 'Gradient descent intuition', kind: 'learn', minutes: 55, skill: 'Machine Learning' },
          { title: 'Train and evaluate a regressor', kind: 'build', minutes: 60, skill: 'Machine Learning' },
          { title: 'Cross-validation and leakage drills', kind: 'practice', minutes: 45, skill: 'Statistics' },
          { title: 'Mini-quiz: evaluation check', kind: 'assess', minutes: 20, skill: 'Machine Learning' },
        ],
      },
      {
        title: 'Data handling',
        description: 'SQL fluency for real datasets.',
        tasks: [
          { title: 'Joins and aggregations deep-dive', kind: 'learn', minutes: 40, skill: 'SQL' },
          { title: 'Window functions practice set', kind: 'practice', minutes: 50, skill: 'SQL' },
          { title: 'Build a dataset cleaning notebook', kind: 'build', minutes: 60, skill: 'SQL' },
        ],
      },
    ],
  },
  {
    title: 'Deep Learning',
    description: 'Neural networks and modern tooling.',
    focus: ['Deep Learning'],
    status: 'upcoming',
    milestones: [
      {
        title: 'Neural nets in practice',
        description: 'From perceptrons to training loops.',
        tasks: [
          { title: 'How neural nets learn', kind: 'learn', minutes: 50, skill: 'Deep Learning' },
          { title: 'Train an image classifier', kind: 'build', minutes: 90, skill: 'Deep Learning' },
          { title: 'Overfitting diagnosis drill', kind: 'practice', minutes: 40, skill: 'Deep Learning' },
        ],
      },
    ],
  },
  {
    title: 'Applied AI and portfolio',
    description: 'Ship evidence that you can do the job.',
    focus: ['MLOps', 'Machine Learning'],
    status: 'upcoming',
    milestones: [
      {
        title: 'Capstone project',
        description: 'An end-to-end project an interviewer can click through.',
        tasks: [
          { title: 'Scope and dataset selection', kind: 'learn', minutes: 30, skill: 'MLOps' },
          { title: 'Build the end-to-end pipeline', kind: 'build', minutes: 120, skill: 'Machine Learning' },
          { title: 'Deploy a demo and write it up', kind: 'build', minutes: 90, skill: 'MLOps' },
          { title: 'Review against the role rubric', kind: 'review', minutes: 30, skill: 'Machine Learning' },
        ],
      },
    ],
  },
];

/** Required confidence per skill (template required_skills), used by adaptations. */
export const REQUIRED_LEVELS: Record<string, number> = {
  Python: 70,
  Mathematics: 60,
  Statistics: 60,
  'Machine Learning': 65,
  SQL: 60,
  'Deep Learning': 55,
  MLOps: 45,
};

function taskProgress(tasks: RoadmapTask[]): number {
  const total = tasks.reduce((a, t) => a + t.estimated_minutes, 0);
  if (total === 0) return 0;
  const done = tasks
    .filter((t) => t.status === 'done')
    .reduce((a, t) => a + t.estimated_minutes, 0);
  return Math.round((done / total) * 100);
}

export function recomputeRoadmapTotals(roadmap: RoadmapDetail): RoadmapDetail {
  const phases: RoadmapPhase[] = roadmap.phases.map((p) => {
    const milestones = p.milestones.map((m) => ({
      ...m,
      status: m.tasks.length > 0 && m.tasks.every((t) => t.status === 'done') ? 'done' : m.status === 'done' ? 'active' : m.status,
      progress: taskProgress(m.tasks),
    }));
    const tasks = milestones.flatMap((m) => m.tasks);
    const hours = Math.round((tasks.reduce((a, t) => a + t.estimated_minutes, 0) / 60) * 10) / 10;
    return { ...p, milestones, progress: taskProgress(tasks), estimated_hours: hours };
  });
  const tasks = phases.flatMap((p) => p.milestones.flatMap((m) => m.tasks));
  const total = tasks.reduce((a, t) => a + t.estimated_minutes, 0);
  const done = tasks.filter((t) => t.status === 'done').reduce((a, t) => a + t.estimated_minutes, 0);
  return {
    ...roadmap,
    phases,
    total_minutes: total,
    done_minutes: done,
    progress: total === 0 ? 0 : Math.round((done / total) * 100),
    estimated_hours: Math.round((total / 60) * 10) / 10,
  };
}

export function buildDemoRoadmap(): RoadmapDetail {
  let taskId = 0;
  let milestoneId = 0;
  const phases: RoadmapPhase[] = ROADMAP_SEED.map((p, pi) => ({
    id: pi + 1,
    order: pi + 1,
    title: p.title,
    description: p.description,
    rationale: null,
    focus_skills: [...p.focus],
    status: p.status,
    estimated_hours: 0,
    progress: 0,
    milestones: p.milestones.map((m, mi) => ({
      id: (milestoneId += 1),
      order: mi + 1,
      title: m.title,
      description: m.description,
      rationale: null,
      status: pi === 0 && mi === 0 ? 'active' : 'upcoming',
      estimated_hours: 0,
      progress: 0,
      tasks: m.tasks.map((t, ti) => ({
        id: (taskId += 1),
        order: ti + 1,
        title: t.title,
        description: null,
        kind: t.kind,
        skill_name: t.skill,
        estimated_minutes: t.minutes,
        depends_on: [],
        depends_on_keys: [],
        status: 'pending',
      })),
    })),
  }));
  return recomputeRoadmapTotals({
    id: 1,
    title: 'AI Engineer roadmap · 10 months',
    generator: 'template-v1',
    version: 1,
    is_current: true,
    status: 'active',
    progress: 0,
    done_minutes: 0,
    total_minutes: 0,
    estimated_hours: 0,
    phases,
    created_at: new Date().toISOString(),
  });
}

/** Rule-based adaptations mirroring roadmap/service.py recommend_adaptations. */
export function demoAdaptations(roadmap: RoadmapDetail, twin: TwinAggregate): AdaptationRecommendation[] {
  const recs: AdaptationRecommendation[] = [];
  const levels = new Map(twin.skills.map((s) => [s.name.toLowerCase(), s.confidence]));
  for (const phase of roadmap.phases) {
    for (const skillName of phase.focus_skills) {
      const confidence = levels.get(skillName.toLowerCase());
      const required = REQUIRED_LEVELS[skillName];
      if (
        confidence !== undefined &&
        required !== undefined &&
        confidence < 40 &&
        phase.order > 1 &&
        !recs.some((r) => r.id === `reinforce:${skillName}`)
      ) {
        recs.push({
          id: `reinforce:${skillName}`,
          type: 'reinforcement',
          title: `Reinforce ${skillName} before phase ${phase.order}`,
          reason:
            `${skillName} is at ${confidence}% against a ${required}% target, but phase ${phase.order} ` +
            `('${phase.title}') assumes it. Twin evidence is still onboarding self-assessment — no observed ` +
            `activity yet — so a reinforcement milestone is the safe default.`,
          detail: { skill: skillName, phase_id: phase.id },
        });
      }
    }
  }
  const skipped = roadmap.phases.flatMap((p) => p.milestones.flatMap((m) => m.tasks)).filter((t) => t.status === 'skipped').length;
  if (skipped >= 2) {
    recs.push({
      id: 'review:skipped',
      type: 'review',
      title: `${skipped} skipped tasks need a decision`,
      reason:
        "Skipped work is excluded from progress, which can quietly shrink the roadmap's scope. " +
        'Review whether to reschedule, replace, or drop it in the study planner (Phase 4).',
      detail: { skipped_count: skipped },
    });
  }
  return recs;
}

/** Idempotent reinforcement apply mirroring roadmap/service.py apply_adaptations. */
export function applyDemoAdaptation(roadmap: RoadmapDetail, recommendationId: string): RoadmapDetail {
  const match = /^reinforce:(.+)$/.exec(recommendationId);
  if (!match) return roadmap;
  const skill = match[1];
  const twin = buildDemoTwin();
  const valid = demoAdaptations(roadmap, twin).some((r) => r.id === recommendationId && r.type === 'reinforcement');
  if (!valid) return roadmap;
  const phaseId = (demoAdaptations(roadmap, twin).find((r) => r.id === recommendationId)?.detail as { phase_id?: number } | undefined)?.phase_id;
  const phases = roadmap.phases.map((p) => {
    if (p.id !== phaseId) return p;
    if (p.milestones.some((m) => m.title === `${skill} reinforcement`)) return p; // already applied
    const maxTaskId = Math.max(0, ...roadmap.phases.flatMap((x) => x.milestones.flatMap((m) => m.tasks.map((t) => t.id))));
    const maxMilestoneId = Math.max(0, ...roadmap.phases.flatMap((x) => x.milestones.map((m) => m.id)));
    return {
      ...p,
      milestones: [
        ...p.milestones,
        {
          id: maxMilestoneId + 1,
          order: p.milestones.length + 1,
          title: `${skill} reinforcement`,
          description: `Added by adaptation: prerequisite support for ${skill}.`,
          rationale: null,
          status: 'active',
          estimated_hours: 1.5,
          progress: 0,
          tasks: [
            { id: maxTaskId + 1, order: 1, title: `${skill}: fundamentals refresher`, description: null, kind: 'learn', skill_name: skill, estimated_minutes: 45, depends_on: [], depends_on_keys: [], status: 'pending' },
            { id: maxTaskId + 2, order: 2, title: `${skill}: guided practice set`, description: null, kind: 'practice', skill_name: skill, estimated_minutes: 45, depends_on: [], depends_on_keys: [], status: 'pending' },
          ],
        },
      ],
    };
  });
  return recomputeRoadmapTotals({ ...roadmap, phases, version: roadmap.version });
}

// ---------------------------------------------------------------------------
// Study plan (week anchored on Monday; today always has sessions)
// ---------------------------------------------------------------------------

const RESOURCE_CATALOG: Record<string, LinkedResource[]> = {
  Python: [
    { title: 'Python fluency drills', kind: 'practice', minutes: 30, skill: 'Python', url: null, note: 'Idiom drills from the seeded demo set.' },
    { title: 'Functions and decorators walkthrough', kind: 'video', minutes: 25, skill: 'Python', url: null, note: 'Seeded demo resource.' },
  ],
  Mathematics: [
    { title: 'Vectors, visualized', kind: 'video', minutes: 40, skill: 'Mathematics', url: null, note: 'Seeded demo resource.' },
    { title: 'Probability essentials sheet', kind: 'reading', minutes: 20, skill: 'Mathematics', url: null, note: 'Seeded demo resource.' },
  ],
  'Machine Learning': [
    { title: 'Gradient descent intuition', kind: 'video', minutes: 30, skill: 'Machine Learning', url: null, note: 'Seeded demo resource.' },
    { title: 'Evaluation checklist', kind: 'reading', minutes: 15, skill: 'Machine Learning', url: null, note: 'Seeded demo resource.' },
  ],
  SQL: [
    { title: 'Joins deep-dive', kind: 'video', minutes: 35, skill: 'SQL', url: null, note: 'Seeded demo resource.' },
    { title: 'Window functions practice set', kind: 'practice', minutes: 50, skill: 'SQL', url: null, note: 'Seeded demo resource.' },
  ],
};

export function resourcesForSkill(skill: string | null): LinkedResource[] {
  if (!skill) return [];
  return RESOURCE_CATALOG[skill] ?? [
    { title: `${skill} starter set`, kind: 'practice', minutes: 30, skill, url: null, note: 'Seeded demo resource.' },
  ];
}

interface SessionSeed {
  taskId: number;
  title: string;
  skill: string;
  kind: string;
  minutes: number;
  status: string;
  derived: string;
  actual: number | null;
}

/** First roadmap tasks feed the week; offsets are relative to Monday (0)…Sunday (6). */
function weekSessionSeeds(todayOffset: number): { offset: number; seed: SessionSeed }[] {
  return [
    { offset: Math.max(0, todayOffset - 1), seed: { taskId: 1, title: 'Functions, decorators and generators', skill: 'Python', kind: 'learn', minutes: 45, status: 'done', derived: 'done', actual: 45 } },
    { offset: Math.max(0, todayOffset - 1), seed: { taskId: 2, title: 'OOP refresh: classes and data modelling', skill: 'Python', kind: 'practice', minutes: 40, status: 'planned', derived: 'missed', actual: null } },
    { offset: todayOffset, seed: { taskId: 2, title: 'OOP refresh: classes and data modelling', skill: 'Python', kind: 'practice', minutes: 40, status: 'planned', derived: 'planned', actual: null } },
    { offset: todayOffset, seed: { taskId: 3, title: 'Solve 5 idiom drills', skill: 'Python', kind: 'practice', minutes: 45, status: 'planned', derived: 'planned', actual: null } },
    { offset: todayOffset, seed: { taskId: 4, title: 'Mini-quiz: Python fluency check', skill: 'Python', kind: 'assess', minutes: 20, status: 'planned', derived: 'planned', actual: null } },
    { offset: Math.min(6, todayOffset + 1), seed: { taskId: 5, title: 'Vectors and matrices, visualized', skill: 'Mathematics', kind: 'learn', minutes: 40, status: 'planned', derived: 'planned', actual: null } },
    { offset: Math.min(6, todayOffset + 1), seed: { taskId: 6, title: 'Probability essentials for ML', skill: 'Mathematics', kind: 'learn', minutes: 45, status: 'planned', derived: 'planned', actual: null } },
    { offset: Math.min(6, todayOffset + 2), seed: { taskId: 7, title: 'NumPy practice set', skill: 'Mathematics', kind: 'practice', minutes: 50, status: 'planned', derived: 'planned', actual: null } },
    { offset: Math.min(6, todayOffset + 3), seed: { taskId: 8, title: 'Mini-quiz: math readiness check', skill: 'Mathematics', kind: 'assess', minutes: 20, status: 'planned', derived: 'planned', actual: null } },
  ];
}

export function buildDemoPlan(today = isoDay(new Date())): StudyPlan {
  const weekStart = mondayOfWeek(new Date(`${today}T12:00:00`));
  const todayOffset = Math.round((new Date(`${today}T12:00:00`).getTime() - new Date(`${weekStart}T12:00:00`).getTime()) / 86_400_000);
  let sessionId = 0;
  const byOffset = new Map<number, StudySessionItem[]>();
  for (const { offset, seed } of weekSessionSeeds(todayOffset)) {
    sessionId += 1;
    const item: StudySessionItem = {
      id: sessionId,
      roadmap_task_id: seed.taskId,
      task_title: seed.title,
      skill_name: seed.skill,
      kind: seed.kind,
      scheduled_date: addDaysISO(weekStart, offset),
      minutes_planned: seed.minutes,
      minutes_actual: seed.actual,
      order: (byOffset.get(offset)?.length ?? 0) + 1,
      status: seed.status,
      derived_state: seed.derived,
      reason: null,
      overflow: false,
      rescheduled_from_id: null,
      resources: resourcesForSkill(seed.skill),
    };
    byOffset.set(offset, [...(byOffset.get(offset) ?? []), item]);
  }
  const budgets = [120, 120, 120, 120, 120, 240, 240];
  const days: StudyDay[] = Array.from({ length: 7 }, (_, offset) => {
    const sessions = byOffset.get(offset) ?? [];
    const used = sessions.reduce((a, s) => a + s.minutes_planned, 0);
    return {
      day: addDaysISO(weekStart, offset),
      kind: offset < 5 ? 'study' : 'weekend',
      budget_minutes: budgets[offset],
      used_minutes: used,
      sessions,
      explanation: sessions.length === 0 ? 'No time budgeted — rest or catch-up day.' : `${used} of ${budgets[offset]} min planned.`,
    };
  });
  return recomputePlanTotals({
    id: 1,
    roadmap_id: 1,
    week_start: weekStart,
    status: 'active',
    total_minutes: 0,
    explanation: `Week of ${weekStart}: roadmap work in dependency order against 18h of Twin capacity.`,
    days,
    deferred: [],
    missed_count: 0,
    created_at: new Date().toISOString(),
  });
}

export function recomputePlanTotals(plan: StudyPlan): StudyPlan {
  const days: StudyDay[] = plan.days.map((d) => {
    const sessions = d.sessions.filter((s) => s.status !== 'rescheduled');
    const used = sessions.reduce((a, s) => a + s.minutes_planned, 0);
    return { ...d, sessions: d.sessions, used_minutes: used };
  });
  const all = days.flatMap((d) => d.sessions).filter((s) => s.status !== 'rescheduled');
  return {
    ...plan,
    days,
    total_minutes: all.reduce((a, s) => a + s.minutes_planned, 0),
    missed_count: all.filter((s) => s.derived_state === 'missed').length,
  };
}

/** Consistency derived from demo sessions, mirroring study/service.py copy. */
export function demoConsistency(plan: StudyPlan): {
  streak_days: number;
  sessions_completed_14d: number;
  minutes_14d: number;
  completion_rate_14d: number;
  explanation: string;
} {
  const all = plan.days.flatMap((d) => d.sessions);
  const done = all.filter((s) => s.derived_state === 'done');
  const skipped = all.filter((s) => s.derived_state === 'skipped').length;
  const minutes = done.reduce((a, s) => a + (s.minutes_actual ?? s.minutes_planned), 0);
  const rate = done.length === 0 && skipped === 0 ? 0 : Math.round((done.length / Math.max(done.length + skipped, 1)) * 100) / 100;
  const daysWithWork = new Set(done.map((s) => s.scheduled_date));
  const today = isoDay(new Date());
  let cursor = daysWithWork.has(today) ? today : addDaysISO(today, -1);
  let streak = 0;
  while (daysWithWork.has(cursor)) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return {
    streak_days: streak,
    sessions_completed_14d: done.length,
    minutes_14d: minutes,
    completion_rate_14d: rate,
    explanation:
      done.length === 0
        ? 'No finished sessions in the last 14 days — the streak starts with one.'
        : `${done.length} session(s), ${minutes} min in 14 days; ${Math.round(rate * 100)}% of started work finished. ` +
          'Consistency counts finished work, not planned hours.',
  };
}

// ---------------------------------------------------------------------------
// Opportunities (catalog + matching.py port)
// ---------------------------------------------------------------------------

interface OppSeed {
  title: string;
  type: string;
  organization: string;
  location: string;
  remote: boolean;
  deadlineInDays: number | null;
  required: { name: string; weight: number; minimum: number }[];
  nice: string[];
  minYear: number | null;
  description: string;
}

const OPP_SEEDS: OppSeed[] = [
  { title: 'ML Intern', type: 'internship', organization: 'Northwind Labs', location: 'Remote', remote: true, deadlineInDays: 21, required: [{ name: 'Python', weight: 3, minimum: 60 }, { name: 'Machine Learning', weight: 3, minimum: 40 }, { name: 'SQL', weight: 2, minimum: 40 }, { name: 'Docker', weight: 1, minimum: 30 }], nice: ['Open Source', 'MLOps'], minYear: 2, description: 'Three-month remote internship building evaluation pipelines for small models.' },
  { title: 'Backend Intern', type: 'internship', organization: 'Contoso', location: 'Bengaluru (Hybrid)', remote: false, deadlineInDays: 30, required: [{ name: 'Python', weight: 3, minimum: 60 }, { name: 'SQL', weight: 2, minimum: 50 }, { name: 'APIs', weight: 2, minimum: 40 }, { name: 'Git', weight: 1, minimum: 40 }], nice: ['Backend', 'Testing'], minYear: 2, description: 'Ship CRUD services with senior review; Postgres throughout.' },
  { title: 'Junior Data Analyst', type: 'job', organization: 'Fabrikam Insights', location: 'Remote', remote: true, deadlineInDays: 45, required: [{ name: 'SQL', weight: 3, minimum: 60 }, { name: 'Statistics', weight: 2, minimum: 40 }, { name: 'Visualization', weight: 2, minimum: 40 }], nice: ['Data Science'], minYear: 3, description: 'Entry-level analytics role: dashboards, experimentation support.' },
  { title: 'AI Build Weekend', type: 'competition', organization: 'Hackerspace Collective', location: 'Delhi (In person)', remote: false, deadlineInDays: 6, required: [{ name: 'Python', weight: 2, minimum: 40 }, { name: 'Machine Learning', weight: 1, minimum: 20 }], nice: ['Open Source', 'Backend'], minYear: null, description: '48-hour team hackathon; judging weights working demos over decks.' },
  { title: 'Kaggle Playground Series', type: 'competition', organization: 'Kaggle', location: 'Remote', remote: true, deadlineInDays: 60, required: [{ name: 'Python', weight: 2, minimum: 50 }, { name: 'Statistics', weight: 2, minimum: 40 }], nice: ['Machine Learning'], minYear: null, description: 'Monthly beginner-friendly tabular competition.' },
  { title: 'Women in Tech Scholarship', type: 'scholarship', organization: 'Merit Foundation', location: 'Remote', remote: true, deadlineInDays: 50, required: [], nice: ['Machine Learning', 'Open Source'], minYear: null, description: 'Covers certification fees plus a mentorship term.' },
  { title: 'PyCon Sprint Day', type: 'event', organization: 'PyCon India', location: 'Hyderabad (In person)', remote: false, deadlineInDays: 25, required: [{ name: 'Python', weight: 2, minimum: 30 }, { name: 'Git', weight: 1, minimum: 30 }], nice: ['Open Source'], minYear: null, description: 'Guided open-source contribution sprints for first-timers.' },
  { title: 'MLOps Study Group', type: 'event', organization: 'Campus AI Club', location: 'Remote', remote: true, deadlineInDays: null, required: [], nice: ['MLOps', 'Machine Learning'], minYear: null, description: 'Weekly paper-and-pipeline reading group, all levels.' },
  { title: 'Data Engineering Intern (closed)', type: 'internship', organization: 'Adventure Works', location: 'Remote', remote: true, deadlineInDays: -5, required: [{ name: 'SQL', weight: 3, minimum: 60 }, { name: 'Python', weight: 2, minimum: 50 }], nice: [], minYear: null, description: 'Past deadline — kept to exercise expiry handling.' },
  { title: 'Frontend Intern', type: 'internship', organization: 'Tailspin Traders', location: 'Remote', remote: true, deadlineInDays: 18, required: [{ name: 'JavaScript', weight: 3, minimum: 60 }, { name: 'APIs', weight: 1, minimum: 30 }], nice: ['Frontend'], minYear: 1, description: 'Low overlap on purpose: shows honest low scores, not flattery.' },
];

const ROLE_FAMILY_BONUS: Record<string, string[]> = {
  internship: ['engineer', 'developer', 'analyst', 'designer', 'scientist'],
  job: ['engineer', 'developer', 'analyst', 'designer', 'scientist'],
  competition: ['engineer', 'developer', 'builder', 'founder'],
  scholarship: [],
  event: [],
};

export function buildDemoOpportunities(): MatchedOpportunity[] {
  const today = isoDay(new Date());
  const levels = new Map(DEMO_SKILLS.map((s) => [s.name.toLowerCase(), s.confidence]));
  const targetRole = 'AI Engineer';
  const interests = ['Machine Learning', 'Backend', 'Open Source'];
  const year = 2;
  const scored = OPP_SEEDS.map((seed, i) => {
    const deadline = seed.deadlineInDays === null ? null : addDaysISO(today, seed.deadlineInDays);
    const expired = deadline !== null && deadline < today;
    let relevance = 0;
    let eligible = true;
    let ineligible: string | null = null;
    const because: string[] = [];
    const gaps: string[] = [];
    if (expired) {
      eligible = false;
      ineligible = 'The deadline has passed.';
    } else if (seed.minYear !== null && year < seed.minYear) {
      eligible = false;
      ineligible = `Requires year ${seed.minYear}+ (you are year ${year}).`;
    } else {
      let matched = 0;
      let total = 0;
      for (const req of seed.required) {
        total += req.weight;
        const level = levels.get(req.name.toLowerCase());
        if (level === undefined) gaps.push(`${req.name} — not on record yet (${req.minimum}% expected)`);
        else if (level >= req.minimum) {
          matched += req.weight;
          because.push(`${req.name} at ${level}% (needs ${req.minimum}%)`);
        } else gaps.push(`${req.name} at ${level}% — ${req.minimum - level} pts short of ${req.minimum}%`);
      }
      const base = total > 0 ? bankersRound((matched / total) * 100) : 50;
      let bonus = 0;
      const family = ROLE_FAMILY_BONUS[seed.type] ?? [];
      if (family.some((token) => targetRole.toLowerCase().includes(token))) {
        bonus += 5;
        because.push(`Fits your ${targetRole} trajectory (+5)`);
      }
      const shared = [...new Set(interests.map((x) => x.toLowerCase()))].filter((x) => seed.nice.some((n) => n.toLowerCase() === x)).sort();
      if (shared.length > 0) {
        const ib = Math.min(shared.length, 3);
        bonus += ib;
        because.push(`Overlaps your interests: ${shared.join(', ')} (+${ib})`);
      }
      relevance = Math.min(99, base + bonus);
      if (seed.required.length === 0) because.push('Open listing — no required skills stated');
    }
    return {
      id: i + 1,
      title: seed.title,
      type: seed.type,
      organization: seed.organization,
      location: seed.location,
      remote: seed.remote,
      deadline,
      required_skills: seed.required.map((r) => ({ ...r })),
      nice_skills: [...seed.nice],
      min_year: seed.minYear,
      description: seed.description,
      source: 'curated',
      source_url: null,
      status: 'active',
      expired,
      saved: false,
      saved_status: null,
      relevance,
      eligible,
      ineligible_reason: ineligible,
      because,
      gaps,
    } satisfies MatchedOpportunity;
  });
  return scored.sort((a, b) => b.relevance - a.relevance);
}

// ---------------------------------------------------------------------------
// Tutors / classes (learning/seed.py)
// ---------------------------------------------------------------------------

export function buildDemoTutors(): Tutor[] {
  return [
    { id: 1, name: 'Priya Nair', headline: 'ML engineer · Python and statistics', bio: 'Five years shipping ML systems; loves first-principles teaching.', subjects: ['Machine Learning', 'Python', 'Statistics'], expertise: ['Machine Learning', 'Python'], hourly_rate: 25, rating: 4.9, total_sessions: 132, availability: ['evening', 'weekend'], status: 'available', match_note: null },
    { id: 2, name: 'Rahul Verma', headline: 'Backend engineer · APIs and SQL', bio: 'Builds high-throughput services; drills fundamentals hard.', subjects: ['APIs', 'SQL', 'Python', 'System Design'], expertise: ['APIs', 'SQL'], hourly_rate: 20, rating: 4.8, total_sessions: 98, availability: ['evening'], status: 'available', match_note: null },
    { id: 3, name: "Sofia D'Souza", headline: 'Data analyst · SQL and storytelling', bio: 'Turns messy data into decisions; visualization-first.', subjects: ['SQL', 'Statistics', 'Visualization'], expertise: ['SQL', 'Visualization'], hourly_rate: 18, rating: 4.7, total_sessions: 64, availability: ['morning', 'weekend'], status: 'available', match_note: null },
    { id: 4, name: 'Arjun Mehta', headline: 'Deep learning researcher', bio: 'Currently on sabbatical — profile kept for unavailable-state handling.', subjects: ['Deep Learning', 'Mathematics'], expertise: ['Deep Learning'], hourly_rate: 30, rating: 4.9, total_sessions: 210, availability: [], status: 'unavailable', match_note: null },
  ];
}

export function buildDemoClasses(): ClassItem[] {
  const at = (days: number, hour: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  return [
    { id: 1, title: 'SQL Gym: 4-week cohort', description: 'Weekly live drills from joins to window functions, with homework review.', subject: 'SQL', level: 'beginner', schedule: { days: ['Saturday'], time: '11:00', duration_minutes: 90 }, starts_at: at(6, 11), ends_at: at(27, 12), capacity: 30, enrolled_count: 12, spots_left: 18, status: 'open', tutor_name: 'Rahul Verma', enrollment_status: null },
    { id: 2, title: 'ML Paper Reading Club', description: 'Weekly guided paper discussions; implement one idea per month.', subject: 'Machine Learning', level: 'intermediate', schedule: { days: ['Wednesday'], time: '19:00', duration_minutes: 60 }, starts_at: at(4, 19), ends_at: at(60, 20), capacity: 2, enrolled_count: 2, spots_left: 0, status: 'open', tutor_name: 'Priya Nair', enrollment_status: null },
    { id: 3, title: 'Cancelled: Weekend Deep Learning', description: 'Kept to exercise cancelled-class handling.', subject: 'Deep Learning', level: 'advanced', schedule: { days: ['Sunday'], time: '10:00', duration_minutes: 120 }, starts_at: at(8, 10), ends_at: at(36, 12), capacity: 20, enrolled_count: 0, spots_left: 20, status: 'cancelled', tutor_name: null, enrollment_status: null },
  ];
}

export function buildDemoTutorSessions(): TutorSession[] {
  return [];
}

// ---------------------------------------------------------------------------
// Notifications (digest copy)
// ---------------------------------------------------------------------------

export function buildDemoNotifications(plan: StudyPlan): AppNotification[] {
  const todaySessions = plan.days.flatMap((d) => d.sessions).filter((s) => s.scheduled_date === isoDay(new Date()) && ['planned', 'in_progress'].includes(s.status));
  const total = todaySessions.reduce((a, s) => a + s.minutes_planned, 0);
  const now = new Date().toISOString();
  return [
    { id: 1, kind: 'twin', title: 'Twin seeded from onboarding', body: 'Confidence is medium until observed activity arrives — finishing sessions adds evidence.', link: null, read_at: null, created_at: now },
    { id: 2, kind: 'reminder', title: `Today: ${todaySessions.length} sessions · ${total} min`, body: 'Your plan is ready. Start with the first item — it unlocks the rest.', link: '/study?view=today', read_at: null, created_at: now },
  ];
}
